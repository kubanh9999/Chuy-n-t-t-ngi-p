from django.db import transaction
from django.db.models import Count, Prefetch, Q
from django.shortcuts import get_object_or_404
from rest_framework.decorators import api_view
from rest_framework.exceptions import NotFound, PermissionDenied, ValidationError
from rest_framework.response import Response

from .models import ClassChatGroup, ClassEnrollment, ClassMessage, Classroom
from .views import scope


def rooms(user):
    if not user.is_active or user.role.name.upper() not in ("TEACHER", "STUDENT"):
        raise PermissionDenied()
    members = ClassEnrollment.objects.filter(status="active", student__is_active=True).select_related("student")
    return scope(user, Classroom.objects.select_related("teacher", "chat_group")).prefetch_related(
        Prefetch("enrollments", queryset=members, to_attr="members")
    )


def participants(room):
    people = [entry.student for entry in room.members]
    if room.teacher.is_active:
        people.insert(0, room.teacher)
    return {str(person.pk): person for person in people}


def text_field(request, key, limit):
    value = request.data.get(key) if isinstance(request.data, dict) else None
    if not isinstance(value, str) or not 0 < len(value.strip()) <= limit:
        raise ValidationError(f"Nhập từ 1 đến {limit} ký tự.")
    return value.strip()


@api_view(["GET"])
def inbox(request):
    user = request.user
    counts = {}
    for row in user.unread_class_messages.values("room_id", "recipient_id", "sender_id").annotate(n=Count("id")):
        key = (row["room_id"], str(row["sender_id"]) if row["recipient_id"] else "group")
        counts[key] = counts.get(key, 0) + row["n"]
    result = []
    for room in rooms(user).order_by("name"):
        group = getattr(room, "chat_group", None)
        peers = [{"id": key, "name": member.full_name, "teacher": member.pk == room.teacher_id,
                  "unread": counts.get((room.pk, key), 0)}
                 for key, member in participants(room).items() if member.pk != user.pk]
        result.append({"id": room.pk, "name": room.name, "peers": peers,
                       "group": group.name if group else None, "unread": counts.get((room.pk, "group"), 0)})
    return Response(result)


@api_view(["POST"])
def create_group(request, room_id):
    room = get_object_or_404(rooms(request.user), pk=room_id, teacher=request.user)
    group, _ = ClassChatGroup.objects.get_or_create(
        room=room, defaults={"name": text_field(request, "name", 100)}
    )
    return Response({"name": group.name})


def payload(message):
    return {"id": message.pk, "sender": message.sender_id, "name": message.sender.full_name,
            "body": message.body, "time": message.created_at}


@api_view(["GET", "POST"])
def thread(request, room_id, peer, before=None):
    user = request.user
    room = get_object_or_404(rooms(user), pk=room_id)
    members = participants(room)
    members.pop(str(user.pk), None)
    messages = room.class_messages.all()
    if peer == "group" and hasattr(room, "chat_group"):
        recipient = None
        audience = list(members.values())
        messages = messages.filter(recipient__isnull=True)
    elif peer in members:
        recipient = members[peer]
        audience = [recipient]
        messages = messages.filter(Q(sender=user, recipient=recipient) | Q(sender=recipient, recipient=user))
    else:
        raise NotFound("Cuộc trò chuyện không còn khả dụng.")
    if request.method == "POST":
        if isinstance(request.data, dict) and "read" in request.data:
            last = request.data["read"]
            if type(last) is not int or not 0 < last < 2**63:
                raise ValidationError("Mốc đọc không hợp lệ.")
            seen = messages.filter(pk__lte=last, unread_by=user)
            ClassMessage.unread_by.through.objects.filter(user=user, classmessage__in=seen).delete()
            return Response({"ok": True})
        with transaction.atomic():
            sent = ClassMessage.objects.create(room=room, sender=user, recipient=recipient,
                                               body=text_field(request, "body", 4000))
            sent.unread_by.add(*audience)
        return Response(payload(sent))
    if before:
        messages = messages.filter(pk__lt=before)
    page = list(messages.select_related("sender").order_by("-pk")[:51])
    return Response({"items": [payload(m) for m in reversed(page[:50])], "more": len(page) > 50})

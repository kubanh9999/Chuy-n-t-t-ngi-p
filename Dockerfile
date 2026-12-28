FROM node:24-bookworm-slim AS frontend
WORKDIR /web
COPY eduspace-frontend/package*.json ./
RUN npm ci
COPY eduspace-frontend/ ./
RUN npm run build

FROM python:3.12-slim
WORKDIR /app
ENV DEBUG=0 USE_SQLITE=0 EDUSPACE_HOSTED=1 PYTHONUNBUFFERED=1 PYTHONDONTWRITEBYTECODE=1
COPY eduspace-backend/requirements*.txt ./
RUN pip install --no-cache-dir -r requirements-hosted.txt
COPY eduspace-backend/ ./
COPY --from=frontend /web/dist ./web
CMD ["sh", "-c", "python manage.py migrate --noinput && exec gunicorn config.wsgi:application --bind 0.0.0.0:${PORT:-8000} --workers 1 --threads 4 --timeout 90"]

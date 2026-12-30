import fs from "node:fs/promises";
import { pathToFileURL } from "node:url";
const { Workbook, SpreadsheetFile } = await import(pathToFileURL("C:/Program Files/WindowsApps/OpenAI.CodexPrimaryRuntime.v26-1221-1159-0_26.1221.1159.0_x64__3k8sg7r9htsxt/dependencies/node/node_modules/@oai/artifact-tool/dist/artifact_tool.mjs"));

const outputDir = "outputs/student-accounts";
await fs.mkdir(outputDir, { recursive: true });
const rows = [
  ["STT", "Họ và tên", "Email", "Mật khẩu mẫu", "Trạng thái"],
  [1, "Nguyễn Thùy Lan", "hs.lan@eduspace.edu.vn", "EduSpace@2026", "Chưa gán khối/lớp"],
  [2, "Trần Hoàng Nam", "hs.nam@eduspace.edu.vn", "EduSpace@2026", "Chưa gán khối/lớp"],
  [3, "Lê Minh Hà", "hs.ha@eduspace.edu.vn", "EduSpace@2026", "Chưa gán khối/lớp"],
  [4, "Phạm Gia Khánh", "hs.khanh@eduspace.edu.vn", "EduSpace@2026", "Chưa gán khối/lớp"],
  [5, "Nguyễn Khánh Vy", "hs.vy@eduspace.edu.vn", "EduSpace@2026", "Chưa gán khối/lớp"],
  [6, "Đỗ Thành Long", "hs.long@eduspace.edu.vn", "EduSpace@2026", "Chưa gán khối/lớp"],
  [7, "Vũ Ngọc Trang", "hs.trang@eduspace.edu.vn", "EduSpace@2026", "Chưa gán khối/lớp"],
  [8, "Bùi Minh Phúc", "hs.phuc@eduspace.edu.vn", "EduSpace@2026", "Chưa gán khối/lớp"],
  [9, "Hoàng Anh Quỳnh", "hs.quynh@eduspace.edu.vn", "EduSpace@2026", "Chưa gán khối/lớp"],
  [10, "Nguyễn Quốc Tuấn", "hs.tuan@eduspace.edu.vn", "EduSpace@2026", "Chưa gán khối/lớp"],
  [11, "Trần Phương Thảo", "hs.thao@eduspace.edu.vn", "EduSpace@2026", "Chưa gán khối/lớp"],
  [12, "Phạm Minh Đức", "hs.duc@eduspace.edu.vn", "EduSpace@2026", "Chưa gán khối/lớp"],
];
const workbook = Workbook.create({ defaultFont: "Aptos" });
const sheet = workbook.worksheets.add("Tài khoản học sinh");
sheet.getRange("A1:E13").values = rows;
sheet.getRange("A1:E1").format = { fill: "#173B63", font: { bold: true, color: "#FFFFFF", size: 11 } };
sheet.getRange("A2:E13").format.font = { size: 11, color: "#163250" };
sheet.getRange("A1:E13").format.verticalAlignment = "Center";
sheet.getRange("A1:A13").format.horizontalAlignment = "Center";
sheet.getRange("A1:E13").format.wrapText = true;
sheet.getRange("A1:A13").format.columnWidth = 8;
sheet.getRange("B1:B13").format.columnWidth = 25;
sheet.getRange("C1:C13").format.columnWidth = 31;
sheet.getRange("D1:D13").format.columnWidth = 20;
sheet.getRange("E1:E13").format.columnWidth = 22;
sheet.getRange("A1:E13").format.rowHeight = 23;
sheet.freezePanes.freezeRows(1);
const table = sheet.tables.add("A1:E13", true, "StudentAccounts");
table.showFilterButton = true;
table.style = "TableStyleMedium2";
const preview = await workbook.render({ sheetName: sheet.name, autoCrop: "all", scale: 1, format: "png" });
await fs.writeFile(`${outputDir}/student-accounts-preview.png`, new Uint8Array(await preview.arrayBuffer()));
const file = await SpreadsheetFile.exportXlsx(workbook);
await file.save(`${outputDir}/student-accounts.xlsx`);
console.log(`${outputDir}/student-accounts.xlsx`);

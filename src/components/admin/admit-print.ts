export function printDocument(title: string, bodyHtml: string) {
  const w = window.open("", "_blank");
  if (!w) return;
  w.document.write(`
    <!DOCTYPE html><html><head><title>${title}</title>
    <style>
      @page { size: A4; margin: 12mm; }
      body { font-family: 'Segoe UI', Tahoma, sans-serif; margin: 0; padding: 0; color: #111; line-height: 1.4; }
      .center { text-align: center; }
      .card-container { position: relative; overflow: hidden; border: 2px solid #b91c1c; border-radius: 8px; padding: 20px; background: #fff; }
      .watermark { position: absolute; top: 48%; left: 50%; transform: translate(-50%, -50%) rotate(-25deg); opacity: 0.07; font-size: 58px; font-weight: 900; color: #b91c1c; pointer-events: none; text-align: center; width: 100%; text-transform: uppercase; z-index: 0; }
      .header { border-bottom: 2px solid #b91c1c; padding-bottom: 8px; margin-bottom: 14px; position: relative; z-index: 1; }
      .school-title { font-size: 20px; font-weight: bold; color: #b91c1c; margin: 0; }
      .sub-title { font-size: 12px; color: #444; margin-top: 2px; }
      .admit-title { font-size: 15px; font-weight: bold; background: #fee2e2; border: 1px solid #b91c1c; display: inline-block; padding: 4px 16px; border-radius: 4px; margin-top: 8px; }
      .details-table { width: 100%; border-collapse: collapse; margin-top: 10px; position: relative; z-index: 1; }
      .details-table td { padding: 7px 10px; border: 1px solid #ddd; font-size: 13px; }
      .details-table td.label { font-weight: 600; width: 28%; background: #f9fafb; }
      .photo-box { width: 100px; height: 120px; border: 2px dashed #888; display: flex; align-items: center; justify-content: center; text-align: center; font-size: 11px; color: #666; float: right; margin-left: 12px; background: #fafafa; }
      .rules-box { margin-top: 16px; border: 1px solid #cbd5e1; padding: 10px 14px; border-radius: 4px; font-size: 11px; background: #f8fafc; position: relative; z-index: 1; }
      .signatures { margin-top: 45px; display: flex; justify-content: space-between; font-size: 12px; font-weight: 600; position: relative; z-index: 1; }
      .sheet-table { width: 100%; border-collapse: collapse; margin-top: 12px; font-size: 11px; }
      .sheet-table th, .sheet-table td { border: 1px solid #333; padding: 6px 8px; text-align: left; }
      .sheet-table th { background: #f1f5f9; font-weight: bold; }
    </style></head><body>${bodyHtml}<script>window.onload=function(){window.print();};</script></body></html>
  `);
  w.document.close();
}

export function generateAdmitCardHtml(app: Record<string, any>, btn?: Record<string, any>) {
  const examTitle = btn?.["title_or"] || btn?.["title_en"] || "ପ୍ରବେଶିକା ପରୀକ୍ଷା / ଇଭେଣ୍ଟ";
  const venue = btn?.["venue"] || "ଶ୍ରୀ ସରସ୍ୱତୀ ଶିଶୁ ବିଦ୍ୟା ମନ୍ଦିର, ଶଙ୍ଖୁଳା";
  const date = btn?.["event_date"] || "N/A";
  return `
    <div class="card-container">
      <div class="watermark">SSVM SANKHULA</div>
      <div class="header center">
        <h1 class="school-title">ଶ୍ରୀ ସରସ୍ୱତୀ ଶିଶୁ ବିଦ୍ୟା ମନ୍ଦିର, ଶଙ୍ଖୁଳା</h1>
        <div class="sub-title">Saraswati Shishu Vidya Mandir, Sankhula, Mayurbhanj, Odisha</div>
        <div class="admit-title">ADMIT CARD / ପ୍ରବେଶ ପତ୍ର</div>
      </div>
      <div>
        <div class="photo-box">Affix Recent<br/>Passport Photo</div>
        <table class="details-table">
          <tr><td class="label">Roll Number:</td><td><strong style="font-size:16px; color:#b91c1c;">${app["roll_number"] || "N/A"}</strong></td></tr>
          <tr><td class="label">Event / Exam:</td><td><strong>${examTitle}</strong></td></tr>
          <tr><td class="label">Candidate Name:</td><td><strong>${app["applicant_name"] || "N/A"}</strong></td></tr>
          <tr><td class="label">Class:</td><td>${app["class_name"] || "N/A"}</td></tr>
          <tr><td class="label">Mobile No:</td><td>${app["phone"] || "N/A"}</td></tr>
          <tr><td class="label">Exam Date:</td><td>${date}</td></tr>
          <tr><td class="label">Exam Venue:</td><td>${venue}</td></tr>
        </table>
      </div>
      <div class="rules-box">
        <strong>ନିର୍ଦ୍ଦେଶାବଳୀ (Guidelines):</strong>
        <ol style="margin:4px 0 0 16px; padding:0;">
          <li>ପରୀକ୍ଷା/କାର୍ଯ୍ୟକ୍ରମ ଆରମ୍ଭର ୩୦ ମିନିଟ୍ ପୂର୍ବରୁ କେନ୍ଦ୍ରରେ ପହଞ୍ଚିବା ବାଧ୍ୟତାମୂଳକ।</li>
          <li>ଏହି ପ୍ରବେଶ ପତ୍ର (Admit Card) ସହିତ ବୈଧ ପରିଚୟ ପତ୍ର ସାଙ୍ଗରେ ଆଣିବେ।</li>
          <li>ପରୀକ୍ଷା ହଲ୍ ଭିତରକୁ କୌଣସି ଇଲେକ୍ଟ୍ରୋନିକ୍ ଯନ୍ତ୍ରପାତି ଅନୁମୋଦିତ ନୁହେଁ।</li>
        </ol>
      </div>
      <div class="signatures">
        <div>___________________________<br/>ପରୀକ୍ଷାର୍ଥୀଙ୍କ ଦସ୍ତଖତ (Candidate Signature)</div>
        <div>___________________________<br/>କେନ୍ଦ୍ର ନିରୀକ୍ଷକ (Invigilator Signature)</div>
      </div>
    </div>
  `;
}

export function generateSheetHtml(title: string, date: string, apps: Record<string, any>[]) {
  const rows = apps.map((a, i) => `
    <tr>
      <td style="text-align:center;">${i + 1}</td>
      <td><strong>${a["roll_number"] || ""}</strong></td>
      <td>${a["applicant_name"] || ""}</td>
      <td>${a["class_name"] || ""}</td>
      <td>${a["phone"] || ""}</td>
      <td style="width:110px;"></td>
      <td style="width:140px;"></td>
    </tr>
  `).join("");
  return `
    <div class="header center">
      <h1 class="school-title">ଶ୍ରୀ ସରସ୍ୱତୀ ଶିଶୁ ବିଦ୍ୟା ମନ୍ଦିର, ଶଙ୍ଖୁଳା</h1>
      <div class="sub-title">ATTENDANCE & SIGNATURE SHEET / ଉପସ୍ଥିତି ଓ ଦସ୍ତଖତ ତାଲିକା</div>
      <div style="margin-top:4px; font-weight:bold; font-size:13px;">${title} | ତାରିଖ: ${date}</div>
    </div>
    <table class="sheet-table">
      <thead><tr><th>Sl</th><th>Roll No</th><th>Candidate Name</th><th>Class</th><th>Phone</th><th>Room / Desk</th><th>Candidate Signature</th></tr></thead>
      <tbody>${rows}</tbody>
    </table>
    <div class="signatures" style="margin-top:35px;">
      <div>Invigilator Signature: __________________</div>
      <div>Centre Superintendent: __________________</div>
    </div>
  `;
}
export function printAdmitCard(app: Record<string, any>, btn?: Record<string, any>) {
  const html = generateAdmitCardHtml(app, btn);
  printDocument(`Admit Card - ${app["student_name"] || app["applicant_name"] || "Student"}`, html);
}

export function printDocument(titleOrHtml: string, bodyHtml?: string) {
  const title = bodyHtml !== undefined ? titleOrHtml : "SSVM Sankhula Document";
  const html = bodyHtml !== undefined ? bodyHtml : titleOrHtml;
  
  const w = window.open("", "_blank");
  if (!w) {
    // Fallback: IFRAME for mobile & PWA pop-up blocker
    const iframe = document.createElement("iframe");
    iframe.style.position = "fixed";
    iframe.style.right = "0";
    iframe.style.bottom = "0";
    iframe.style.width = "0";
    iframe.style.height = "0";
    iframe.style.border = "0";
    document.body.appendChild(iframe);
    const doc = iframe.contentWindow?.document;
    if (doc) {
      doc.open();
      doc.write(html);
      doc.close();
      setTimeout(() => {
        iframe.contentWindow?.focus();
        iframe.contentWindow?.print();
        setTimeout(() => document.body.removeChild(iframe), 2000);
      }, 400);
    }
    return;
  }

  w.document.open();
  w.document.write(
    html.includes("<!DOCTYPE html>")
      ? html
      : `<!DOCTYPE html><html><head><title>${title}</title><style>@page { size: A4; margin: 12mm; } body { font-family: 'Segoe UI', Tahoma, sans-serif; margin: 0; padding: 0; color: #111; }</style></head><body>${html}</body></html>`
  );
  w.document.close();
  w.focus();
  setTimeout(() => {
    try {
      w.print();
    } catch {}
  }, 350);
}

export function generateAdmitCardHtml(app: Record<string, any>, btn?: Record<string, any>) {
  const examTitle = btn?.["title_or"] || btn?.["title_en"] || "ପ୍ରବେଶିକା ପରୀକ୍ଷା / ଇଭେଣ୍ଟ";
  const venue = btn?.["venue"] || "ଶ୍ରୀ ସରସ୍ୱତୀ ଶିଶୁ ବିଦ୍ୟା ମନ୍ଦିର, ଶଙ୍ଖୁଳା";
  const date = btn?.["event_date"] || "N/A";
  return `
    <div style="border: 2px solid #b91c1c; border-radius: 8px; padding: 20px; background: #fff; position: relative;">
      <div style="text-align: center; border-bottom: 2px solid #b91c1c; padding-bottom: 8px; margin-bottom: 14px;">
        <h1 style="font-size: 20px; font-weight: bold; color: #b91c1c; margin: 0;">ଶ୍ରୀ ସରସ୍ୱତୀ ଶିଶୁ ବିଦ୍ୟା ମନ୍ଦିର, ଶଙ୍ଖୁଳା</h1>
        <div style="font-size: 12px; color: #444; margin-top: 2px;">Saraswati Shishu Vidya Mandir, Sankhula, Bhadrak, Odisha</div>
        <div style="font-size: 15px; font-weight: bold; background: #fee2e2; border: 1px solid #b91c1c; display: inline-block; padding: 4px 16px; border-radius: 4px; margin-top: 8px;">ADMIT CARD / ପ୍ରବେଶ ପତ୍ର</div>
      </div>
      <div>
        <table style="width: 100%; border-collapse: collapse; margin-top: 10px;">
          <tr><td style="padding: 7px 10px; border: 1px solid #ddd; font-weight: 600; width: 28%; background: #f9fafb;">Roll Number:</td><td style="padding: 7px 10px; border: 1px solid #ddd;"><strong style="font-size:16px; color:#b91c1c;">${app["roll_number"] || "N/A"}</strong></td></tr>
          <tr><td style="padding: 7px 10px; border: 1px solid #ddd; font-weight: 600; background: #f9fafb;">Event / Exam:</td><td style="padding: 7px 10px; border: 1px solid #ddd;"><strong>${examTitle}</strong></td></tr>
          <tr><td style="padding: 7px 10px; border: 1px solid #ddd; font-weight: 600; background: #f9fafb;">Candidate Name:</td><td style="padding: 7px 10px; border: 1px solid #ddd;"><strong>${app["applicant_name"] || "N/A"}</strong></td></tr>
          <tr><td style="padding: 7px 10px; border: 1px solid #ddd; font-weight: 600; background: #f9fafb;">Class:</td><td style="padding: 7px 10px; border: 1px solid #ddd;">${app["class_name"] || "N/A"}</td></tr>
          <tr><td style="padding: 7px 10px; border: 1px solid #ddd; font-weight: 600; background: #f9fafb;">Mobile No:</td><td style="padding: 7px 10px; border: 1px solid #ddd;">${app["phone"] || "N/A"}</td></tr>
          <tr><td style="padding: 7px 10px; border: 1px solid #ddd; font-weight: 600; background: #f9fafb;">Exam Date:</td><td style="padding: 7px 10px; border: 1px solid #ddd;">${date}</td></tr>
          <tr><td style="padding: 7px 10px; border: 1px solid #ddd; font-weight: 600; background: #f9fafb;">Exam Venue:</td><td style="padding: 7px 10px; border: 1px solid #ddd;">${venue}</td></tr>
        </table>
      </div>
      <div style="margin-top: 16px; border: 1px solid #cbd5e1; padding: 10px 14px; border-radius: 4px; font-size: 11px; background: #f8fafc;">
        <strong>ନିର୍ଦ୍ଦେଶାବଳୀ (Guidelines):</strong>
        <ol style="margin:4px 0 0 16px; padding:0;">
          <li>ପରୀକ୍ଷା ଆରମ୍ଭର ୩୦ ମିନିଟ୍ ପୂର୍ବରୁ କେନ୍ଦ୍ରରେ ପହଞ୍ଚିବା ବାଧ୍ୟତାମୂଳକ।</li>
          <li>ଏହି ପ୍ରବେଶ ପତ୍ର ସହିତ ବୈଧ ପରିଚୟ ପତ୍ର ସାଙ୍ଗରେ ଆଣିବେ।</li>
          <li>ପରୀକ୍ଷା ହଲ୍ ଭିତରକୁ କୌଣସି ଇଲେକ୍ଟ୍ରୋନିକ୍ ଯନ୍ତ୍ରପାତି ଅନୁମୋଦିତ ନୁହେଁ।</li>
        </ol>
      </div>
      <div style="margin-top: 45px; display: flex; justify-content: space-between; font-size: 12px; font-weight: 600;">
        <div>___________________________<br/>ପରୀକ୍ଷାର୍ଥୀଙ୍କ ଦସ୍ତଖତ</div>
        <div>___________________________<br/>କେନ୍ଦ୍ର ନିରୀକ୍ଷକ ଦସ୍ତଖତ</div>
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
    <div style="text-align: center; border-bottom: 2px solid #333; padding-bottom: 8px; margin-bottom: 12px;">
      <h1 style="font-size: 18px; font-weight: bold; margin: 0;">ଶ୍ରୀ ସରସ୍ୱତୀ ଶିଶୁ ବିଦ୍ୟା ମନ୍ଦିର, ଶଙ୍ଖୁଳା</h1>
      <div style="font-size: 12px; color: #444;">ATTENDANCE & SIGNATURE SHEET / ଉପସ୍ଥିତି ଓ ଦସ୍ତଖତ ତାଲିକା</div>
      <div style="margin-top:4px; font-weight:bold; font-size:13px;">${title} | ତାରିଖ: ${date}</div>
    </div>
    <table style="width: 100%; border-collapse: collapse; margin-top: 12px; font-size: 11px;">
      <thead><tr style="background: #f1f5f9;"><th style="border:1px solid #333; padding:6px;">Sl</th><th style="border:1px solid #333; padding:6px;">Roll No</th><th style="border:1px solid #333; padding:6px;">Candidate Name</th><th style="border:1px solid #333; padding:6px;">Class</th><th style="border:1px solid #333; padding:6px;">Phone</th><th style="border:1px solid #333; padding:6px;">Room No</th><th style="border:1px solid #333; padding:6px;">Candidate Signature</th></tr></thead>
      <tbody>${rows}</tbody>
    </table>
  `;
}

export function printAdmitCard(app: Record<string, any>, btn?: Record<string, any>) {
  const html = generateAdmitCardHtml(app, btn);
  printDocument(`Admit Card - ${app["student_name"] || app["applicant_name"] || "Student"}`, html);
}

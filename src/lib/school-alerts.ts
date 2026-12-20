
/**
 * ସ୍କୁଲ୍ ଆଡମିନ୍ (pramodkumarpati594@gmail.com) କୁ ଅଭିଯୋଗ ଓ ନୂଆ ଆବେଦନ ଆଲର୍ଟ
 */
export async function sendAdminEmailAlert({
  subject,
  details,
  senderName,
  senderPhone,
}: {
  subject: string;
  details: string;
  senderName: string;
  senderPhone: string;
}) {
  const adminEmail = "pramodkumarpati594@gmail.com";
  try {
    // ମାଗଣା FormSubmit webhook ଦ୍ୱାରା ଆଡମିନ୍‌ଙ୍କ Gmail କୁ ତୁରନ୍ତ ଇମେଲ୍
    await fetch(`https://formsubmit.co/ajax/${adminEmail}`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify({
        _subject: `[SSVM Sankhula] ${subject}`,
        _template: "table",
        Sender_Name: senderName,
        Phone_Number: senderPhone,
        Details: details,
        Date_Time: new Date().toLocaleString("en-IN"),
      }),
    });
  } catch {
    // ନେଟୱାର୍କ ସମସ୍ୟା ଥିଲେ ମଧ୍ୟ ଆପ୍ ଅଟକିବ ନାହିଁ
  }
}

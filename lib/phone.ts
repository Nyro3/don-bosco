// يحوّل الأرقام العربي لإنجليزي ويشيل المسافات والشرطات
export const normalizePhone = (v: string) =>
  v
    .replace(/[٠-٩]/g, (d) => String("٠١٢٣٤٥٦٧٨٩".indexOf(d)))
    .replace(/[\s-]/g, "");

export const PHONE_RE = /^\+?[0-9]{10,15}$/;

// 01012345678 → https://wa.me/201012345678
export const waLink = (phone: string) => {
  let d = phone.replace(/\D/g, "");
  if (d.startsWith("0")) d = "2" + d;
  return `https://wa.me/${d}`;
};

/* =========================================================================
 *  Flash Check — configuration
 *  Edit this file to change requirements, links, stickers and captions.
 * ========================================================================= */
window.CONFIG = {
  /* ---- Minimum requirements ------------------------------------------------
   * Official rule: RAM 2GB and above. No OS version rule (minVersion 0 = not checked).
   * Any device can also force a result with `ok: true | false` in devices.js.
   */
  requirements: {
    android: { label: "Android", minVersion: 0, minRam: 2 },
    ios: { label: "iOS", minVersion: 0, minRam: 2 },
  },

  /* ---- "Can't find your model?" box ---------------------------------------
   * Shown in the model picker when a search finds nothing. What players type
   * is sent to a Google Form, which saves it to the phone-list spreadsheet.
   *   action     = the form's address ending in /formResponse
   *   brandField = the brand question's id,  e.g. "entry.123456789"
   *                (leave empty if the form has one question for brand + model)
   *   modelField = the model question's id,  e.g. "entry.987654321"
   * While `action` is empty the box stays hidden.
   */
  requestForm: {
    action: "https://docs.google.com/forms/d/e/1FAIpQLSeRjoHnKXl3OUWoGRIJigi_9MCnL5q02aAucyNaIvuRNMPyUw/formResponse",
    brandField: "", // this form has one question, so brand and model go together in modelField
    modelField: "entry.2125254903",
    title: "မတွေ့ဘူးလား? သင့်ဖုန်းမော်ဒယ်ကို ပေးပို့ပါ",
    hint: "စာရင်းထဲ ထပ်ထည့်ပေးပါမယ်။",
    placeholder: "ဥပမာ - Galaxy A15",
    send: "ပို့မည်",
    thanks: "ကျေးဇူးတင်ပါတယ်။ သင့်ဖုန်းမော်ဒယ်ကို လက်ခံရရှိပါပြီ။",
    failed: "ပို့လို့မရသေးပါ။ အင်တာနက်စစ်ပြီး ထပ်ကြိုးစားပါ။",
  },

  /* Shown first on "can't play" results when RAM is too low. */
  ramFailMessage: "RAM 2GB နှင့်အထက် အနည်းဆုံးလိုအပ်ပါတယ်",

  /* "Please note" box. The first line is also shown on the check screen. */
  cautionTitle: "သတိပြုရန်",
  cautions: [
    "Storage Space အနေနဲ့ Android မှာ 0.96 GB နဲ့ iOS မှာ 1.75 GB အနည်းဆုံးရှိဖို့လိုအပ်ပါတယ်။",
    "VPN ချိတ်ထားလျှင် ဖြုတ်ပြီးဆော့ပါ။",
  ],

  /* Line shown above the download button. */
  downloadHint: "အောက်ဖော်ပြပါ Link မှ Flash နောက်ဆုံးဗားရှင်းကို ဒေါင်းလုတ်ရယူပါ။",

  /* ---- Download link ---- */
  downloadUrl: "https://pubggo.go.link/SEAonline",

  /* ---- Link shared together with the result image ---- */
  shareUrl: "", // empty = current page URL
  shareTitle: "PUBG MOBILE FLASH ဆော့လို့ရလား?",
  hashtag: "#PUBGMOBILEFLASH",

  /* ---- Stickers: one is picked at random for each result ----
   * Square images (1080x1080 works well) in assets/stickers/. Add or remove lines freely.
   * Keep them on the same site (not another domain) so "Save image" works.
   */
  stickers: {
    pass: [
      "assets/stickers/pass-1.jpg",
      "assets/stickers/pass-2.jpg",
      "assets/stickers/pass-3.jpg",
      "assets/stickers/pass-4.jpg",
      "assets/stickers/pass-5.jpg",
    ],
    fail: [
      "assets/stickers/fail-1.jpg",
      "assets/stickers/fail-2.jpg",
      "assets/stickers/fail-3.jpg",
      "assets/stickers/fail-4.jpg",
    ],
  },

  /* ---- Extra caption drawn on top of the sticker (random) ----
   * Left empty because the current stickers already have their text drawn in.
   * Add lines here (use \n for line breaks) only for stickers without text.
   */
  captions: { pass: [], fail: [] },

  /* ---- Result texts ---- */
  text: {
    resultTitle: "သင့်ဖုန်းနဲ့ PUBG Mobile Flash ဆော့နိုင်လား?",
    sharePass: "ငါ့ဖုန်းနဲ့ PUBG MOBILE FLASH အေးဆေးဆော့လို့ရတယ်! မင်းဖုန်းရော စစ်ကြည့်ပြီးပြီလား?",
    shareFail: "ငါ့ဖုန်းနဲ့ PUBG MOBILE FLASH မဆော့နိုင်သေးဘူး 😭 မင်းဖုန်းရော စစ်ကြည့်ပါဦး!",
  },
};

/* =========================================================================
 *  Flash Check — configuration
 *  Edit this file to change requirements, links, stickers and captions.
 * ========================================================================= */
window.CONFIG = {
  /* ---- Google Analytics ---------------------------------------------------
   * Paste the GA4 Measurement ID here (looks like "G-XXXXXXXXXX").
   * While it is empty, nothing is loaded and nothing is tracked.
   * Events sent: select_brand, check_result, model_request, share, save_image,
   * download_click (plus GA's automatic page views).
   */
  analyticsId: "G-76HP1DBBNW",

  /* ---- Minimum requirements ------------------------------------------------
   * Official rule: RAM 2GB and above. No OS version rule (minVersion 0 = not checked).
   * Any device can also force a result with `ok: true | false` in devices.js.
   */
  requirements: {
    android: { label: "Android", minVersion: 0, minRam: 2 },
    ios: { label: "iOS", minVersion: 0, minRam: 2 },
  },

  /* ---- "Can't find your model?" box ---------------------------------------
   * Shown under the brand list in the brand picker. The player types the brand and
   * model, picks RAM and gets the result at once; the model and RAM are also
   * sent to a Google Form, which saves them to the phone-list spreadsheet.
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
    ramField: "entry.777756392",
    /* Labels must match the form's dropdown choices exactly. `ram` decides the result. */
    ramOptions: [
      { label: "1 GB နှင့်အထက်", ram: 1 },
      { label: "2 GB နှင့်အထက်", ram: 2 },
      { label: "3 GB နှင့်အထက်", ram: 3 },
    ],
    ramPlaceholder: "RAM ရွေးပါ",
    /* Brand picker texts */
    brandTitle: "ဖုန်းအမှတ်တံဆိပ်",
    brandSearch: "ဘရမ်းအမည် ရိုက်ရှာပါ (ဥပမာ vivo)",
    noBrand: "ဒီအမည်နဲ့ ဘရမ်း မတွေ့ပါ။",
    title: "မတွေ့ဘူးလား? သင့်ဖုန်းဘရမ်းနှင့် မော်ဒယ်ကို ရိုက်ထည့်ပါ",
    hint: "RAM ရွေးပြီး ချက်ချင်းစစ်ဆေးနိုင်ပါတယ်။ စာရင်းထဲလည်း ထပ်ထည့်ပေးပါမယ်။",
    placeholder: "ဘရမ်းနှင့် မော်ဒယ် (ဥပမာ - Nokia G21)",
    send: "စစ်ဆေးမည်",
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
  downloadUrl: "https://pubggo.go.link?adj_t=26nqp4wc_26ru8pvy&adj_campaign=AIsite",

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
      "assets/stickers/pass-6.jpg",
      "assets/stickers/pass-7.jpg",
      "assets/stickers/pass-8.jpg",
      "assets/stickers/pass-9.jpg",
    ],
    fail: [
      "assets/stickers/fail-1.jpg",
      "assets/stickers/fail-2.jpg",
      "assets/stickers/fail-3.jpg",
      "assets/stickers/fail-4.jpg",
      "assets/stickers/fail-5.jpg",
      "assets/stickers/fail-6.jpg",
      "assets/stickers/fail-7.jpg",
      "assets/stickers/fail-8.jpg",
      "assets/stickers/fail-9.jpg",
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

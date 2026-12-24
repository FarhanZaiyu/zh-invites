"use strict";
/* Seller rules, agreed by Farhan on 24 December 2026. Shown in the app and on the privacy page. */
const RULES={en:[
"You must be 18 or older. One person, one account.",
"Give your real name and WhatsApp number.",
"You earn 35% only from sales that are really paid through your link or code.",
"You can withdraw 24 hours after the commission is given, from LKR 500 or $5.",
"If a slip is false or a payment is taken back, the commission is cancelled.",
"Buying through your own link earns no commission.",
"Tell customers the true price. Customers pay Farhan only. Never take the money yourself.",
"No spam, no false promises, and don't pretend to be Farhan.",
"Withdraws go only to a bank account in your own name.",
"Taxes in your country are your responsibility. A seller is not Farhan's employee.",
"If you cheat, your account is blocked and the false sales earn nothing. Money you earned honestly is still paid.",
"If the rules or the commission change, we tell you first. Earlier sales do not change."
],ta:[
"உங்களுக்கு 18 வயது அல்லது அதற்கு மேல் இருக்க வேண்டும். ஒருவருக்கு ஒரு கணக்கு மட்டும்.",
"உண்மையான பெயரையும் WhatsApp எண்ணையும் கொடுக்க வேண்டும்.",
"உங்கள் லிங்க் அல்லது குறியீட்டில் உண்மையாகப் பணம் செலுத்திய விற்பனைக்கு மட்டும் 35% கிடைக்கும்.",
"கமிஷன் கிடைத்து 24 மணி நேரத்துக்குப் பிறகு, LKR 500 அல்லது $5 முதல் எடுக்கலாம்.",
"ரசீது பொய்யாக இருந்தால் அல்லது பணம் திரும்பப் பெறப்பட்டால் கமிஷன் ரத்தாகும்.",
"உங்கள் சொந்த லிங்கில் நீங்களே வாங்கினால் கமிஷன் இல்லை.",
"உண்மையான விலையை மட்டும் சொல்லுங்கள். வாடிக்கையாளர் Farhan-க்கு மட்டுமே பணம் செலுத்த வேண்டும். நீங்கள் பணத்தை வாங்கக் கூடாது.",
"Spam, பொய் வாக்குறுதி, Farhan போல நடிப்பது கூடாது.",
"உங்கள் சொந்தப் பெயரில் உள்ள வங்கிக் கணக்குக்கு மட்டுமே பணம் அனுப்பப்படும்.",
"உங்கள் நாட்டின் வரி உங்கள் பொறுப்பு. விற்பனையாளர் Farhan-இன் ஊழியர் இல்லை.",
"ஏமாற்றினால் கணக்கு முடக்கப்படும், பொய் விற்பனைக்குக் கமிஷன் இல்லை. நேர்மையாகச் சம்பாதித்த பணம் கொடுக்கப்படும்.",
"விதிகளோ கமிஷனோ மாறினால் முன்பே சொல்வோம். பழைய விற்பனைக்கு மாறாது."
]};
document.querySelectorAll("[data-rules]").forEach(o=>RULES[o.dataset.rules].forEach(r=>{const l=document.createElement("li");l.textContent=r;o.append(l)}));

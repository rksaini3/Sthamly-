# Team / Enterprise: draft design (abhi lagu nahi)

- Table: `organizations` (naam, owner, plan, seat_quota) aur `org_members` (org, user, role, seat_type).
- Bhoomikaayen: owner, admin, manager, member. Permissions worker mein check honge, RLS mein nahi.
- Ek user ek sangathan mein (unique index). Badalna ho to pehle decide karein.

## Faisle (default jo maane gaye, 18 Dec)
1. Seat ka daam: Standard ₹299 / Pro ₹699 (dastavez ke hisaab se). Code mein daam abhi nahi, billing jude tab.
2. Billing: owner ek baar bhugtan kare, sadasya ka alag bhugtan nahi.
3. Personal plan: sangathan mein judte hi personal plan ruk jaaye (plan resolution mein tab jodenge, migration lagne ke baad).
4. Vibhag ka credit kota: abhi nahi.

Routes: `worker/src/routes/orgs.ts` (GET/POST /api/org, POST /api/org/members, PATCH/DELETE /api/org/members/:userId).
Seat quota abhi 0 hai, isliye jab tak billing quota nahi badhata, sadasya nahi jud sakte.

## Khule sawaal (pehle ke)
1. Seat ka daam: Standard ₹299 / Pro ₹699 (dastavez) ya kuch aur? Code mein abhi koi daam nahi.
2. Billing: owner ek baar pay kare, ya har seat ka alag? Razorpay ka plan kaise banega?
3. Personal plan wale user jab sangathan mein jud jaayein: unka plan kaun sa maana jaayega?
4. Vibhag ka credit kota: abhi table nahi hai, uska daayra tay nahi.

Dastavez khoj aur Webhook is draft ke baad ke chaaran hain.

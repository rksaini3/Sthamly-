# Team / Enterprise: draft design (abhi lagu nahi)

- Table: `organizations` (naam, owner, plan, seat_quota) aur `org_members` (org, user, role, seat_type).
- Bhoomikaayen: owner, admin, manager, member. Permissions worker mein check honge, RLS mein nahi.
- Ek user ek sangathan mein (unique index). Badalna ho to pehle decide karein.

## Khule sawaal (inka jawab milne par hi aage badhenge)
1. Seat ka daam: Standard ₹299 / Pro ₹699 (dastavez) ya kuch aur? Code mein abhi koi daam nahi.
2. Billing: owner ek baar pay kare, ya har seat ka alag? Razorpay ka plan kaise banega?
3. Personal plan wale user jab sangathan mein jud jaayein: unka plan kaun sa maana jaayega?
4. Vibhag ka credit kota: abhi table nahi hai, uska daayra tay nahi.

Dastavez khoj aur Webhook is draft ke baad ke chaaran hain.

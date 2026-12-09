# DPDP Act 2023: Sthamly checklist

Ye ek working checklist hai, kanuni salah nahi. Final requirements aur deadlines ke liye kanuni salahkar se confirm karein.

Status: ✅ hai · 🟡 adhoora · ❌ nahi hai · ❓ verify karna hai

## 1. Grievance officer aur contact
| Item | Status | Agla kaam |
|---|---|---|
| Data protection contact (naam, email, address) | ❌ | Aap details dein, phir privacy page par jodenge |
| Grievance ka jawab kitne din mein | ❌ | Policy mein likhna (rules ke hisaab se) |

## 2. Consent aur notice
| Item | Status | Agla kaam |
|---|---|---|
| Sign-up par data kyun liya ja raha hai, ye saaf batana | ❓ | Sign-up UI verify karna |
| Consent ka record (kab, kya maana) | ❌ | Database mein consent log banana |
| Consent wapas lene ka tareeka | ❓ | Settings mein option dikhana |

## 3. Account delete
| Item | Status | Agla kaam |
|---|---|---|
| Chats aur memory hatana | ✅ | `DELETE /api/user/data` |
| Poora account delete (login bhi) | ❓ | Delete account page ka behaviour verify karna |
| Delete ke baad backup mein data kab tak rahega | ❌ | Policy mein likhna |

## 4. Data export aur rights
| Item | Status | Agla kaam |
|---|---|---|
| Poora data JSON mein | ✅ | `GET /api/user/export` |
| Correction ka tareeka | 🟡 | Memory edit hota hai, profile ke liye nahi |

## 5. Data retention
| Item | Status | Agla kaam |
|---|---|---|
| Privacy policy mein muddat likhi hai (chat 30 din, upload 12 mahine) | ✅ | Code mein ye muddat sach mein lagu hai ya nahi, verify karna |

## 6. Breach process
| Item | Status | Agla kaam |
|---|---|---|
| Breach hone par kya karna hai (kaun, kitne ghante mein, kise batana) | ❌ | Ek likha hua incident plan banana |
| Logs se pata chalna ki data kab leak hua | 🟡 | Worker logs ka review |

## 7. Security
| Item | Status | Agla kaam |
|---|---|---|
| Row-level security (RLS) | ✅ | 11 migrations mein on hai |
| External audit ya penetration test | ❌ | Kisi security firm se test karana |
| Secrets (API keys) ka rotation | ❓ | Kab badli, ye list banana |

## 8. Payment data
| Item | Status | Agla kaam |
|---|---|---|
| Card ya bank data kahan store hota hai | ❓ | Payment gateway ka data policy check karna |
| Sthamly apne server par card data rakhta hai ya nahi | ❓ | Code aur database mein verify karna |

## 9. Bachchon ka data
| Item | Status | Agla kaam |
|---|---|---|
| 18 saal se kam users ke liye parental consent | ❌ | Age check ya policy statement |

## Agla kaam (order)
1. Grievance officer ki details (aap bhejein).
2. Consent flow aur account delete verify.
3. Breach plan likhna.
4. Payment data check.
5. Security test ki baat.

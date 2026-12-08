// Sthamly: English tool pages (/en/tools/<slug>). Hindi pages lib/toolPages.ts mein hain.
// Same shape aur same SEO rules (seo.test.ts). Title/description toolMeta.ts ke TOOL_META_EN se mel khane chahiye.
// Bundle chhota rakhne ke liye ye file seo.ts se import nahi hoti. Sirf ToolPage aur prerender use karte hain.

import type { ToolPageDef } from "./toolPages";

export const TOOL_PAGES_EN: ToolPageDef[] = [
  {
    slug: "meesho-listing",
    path: "/en/tools/meesho-listing",
    title: "Meesho listing in English, free · Sthamly",
    description:
      "How to write a Meesho product title, description and keywords in English or Hinglish. Simple steps, examples and mistakes to avoid. Try Sthamly free.",
    h1: "How to write a Meesho listing in English",
    intro:
      "A good Meesho listing needs a clear title, the right keywords and simple wording. Sthamly helps you write all three from your product details, in English or Hinglish.",
    steps: [
      "Write the product name, colour, size range, and fabric or material.",
      "Ask Sthamly in the chat for a title, description and keywords.",
      "Copy the reply into Meesho, then check the size, colour and price against your own details.",
    ],
    example: {
      input: "Cotton kurti, yellow, sizes M to XXL, light and comfortable in summer",
      output: "Yellow Cotton Kurti for Women, Light and Comfortable, Sizes M to XXL",
    },
    article: [
      {
        h: "What goes into a Meesho listing",
        p: [
          "A Meesho listing has three parts: the title, the description and the keywords. The title tells the buyer what the product is at a glance. The description covers fabric or material, size details, care instructions and who the product is for. Keywords are the words buyers type when they search, such as 'cotton kurti' or 'kitchen set'. Use only the keywords that truly describe your product.",
          "Write in plain language that your buyers use, such as 'comfortable in summer' or 'easy to wash'. Every claim must be true. If the product is not waterproof, do not use that word. After Sthamly writes the text, check the fabric, sizes and price against your own stock records before you publish.",
        ],
      },
      {
        h: "Common listing mistakes",
        p: [
          "Repeating the same keyword again and again makes the listing hard to read, and it does not guarantee better search results. Keep the wording natural and the keywords relevant.",
          "Wrong size or colour details cause returns and complaints. This is the most costly mistake, so check it first, every time you list a new variant.",
        ],
      },
      {
        h: "Check before you publish",
        p: [
          "Read the title out loud. If it sounds unclear, shorten it and move the most important words to the front: product, key feature, then size or colour.",
          "Compare the description with the real product in your hand. Confirm the size chart, fabric, care instructions and price. Small errors cost trust, and trust is what brings repeat buyers.",
        ],
      },
    ],
    faqs: [
      {
        q: "Can I write the listing in Hindi or Hinglish too?",
        a: "Yes. You can ask Sthamly in English, Hindi or Hinglish, and ask for the listing in the language your buyers read.",
      },
      {
        q: "Does Sthamly guarantee more orders?",
        a: "No tool can guarantee sales. A clear, accurate listing helps buyers find and trust your product, but results also depend on price, photos, reviews and competition.",
      },
      {
        q: "Should I check the listing before posting?",
        a: "Yes. Check fabric, size, colour, price and any claims such as waterproof or original. Only write what is true for your product.",
      },
    ],
  },
  {
    slug: "shop-name-ideas",
    path: "/en/tools/shop-name-ideas",
    title: "Shop name ideas in English and Hindi · Sthamly",
    description:
      "How to pick a short, memorable name for your small shop. Get name ideas in English, Hindi or Hinglish with Sthamly, and check them before you use one.",
    h1: "How to choose a name for your small shop",
    intro:
      "A good shop name is short, easy to say and easy to remember. Sthamly gives name ideas in English, Hindi or Hinglish, based on what you sell and where you sell it.",
    steps: [
      "Tell Sthamly what you sell, your city or area, and the feel you want, such as simple, traditional or modern.",
      "Ask for 10 name ideas and a short reason for each.",
      "Shortlist 2 or 3 names. Search them on Google and WhatsApp, and check that no other shop uses the same name.",
    ],
    example: {
      input: "Homemade pickles and papad, village near Lucknow, traditional feel",
      output: "Ghar Ka Swad: a short, warm name for homemade pickles and papad",
    },
    article: [
      {
        h: "What makes a shop name easy to remember",
        p: [
          "A good shop name is short, easy to spell and easy to say on the phone. Customers often recommend a shop by name to a friend, so a name that is hard to pronounce or spell gets lost. Two or three words are usually enough. A name that hints at what you sell helps people understand your shop without asking.",
          "Think about how the name looks on a board, a bill and a WhatsApp profile picture. Simple letters and a clear font are easier to read from a distance. Test the name by saying it to three people and asking them to repeat it back.",
        ],
      },
      {
        h: "What to avoid",
        p: [
          "Avoid very long names, slang that only you understand, and names that copy an existing brand. Copying a brand can create legal trouble, so check before you use a name you did not create yourself.",
          "Do not assume a name is free just because you could not find it in one search. Search online, check local business listings, and ask a qualified advisor if you plan to register the name or a trademark.",
        ],
      },
      {
        h: "After you pick a name",
        p: [
          "Use the same name everywhere: your board, WhatsApp Business profile, Google Business listing, bills and Instagram handle. Consistent names help customers find you and remember you.",
          "Check whether the matching social media handles and website name are free, even if you do not plan to use them yet. This keeps your options open as the shop grows.",
        ],
      },
    ],
    faqs: [
      {
        q: "Do I need to register my shop name?",
        a: "Registration depends on your business type and state. Sthamly does not give legal advice. Check the rules with your local authority or a qualified advisor.",
      },
      {
        q: "Can I get names in Hindi?",
        a: "Yes. Ask for names in Devanagari, English or Hinglish. Choose the script your customers read most.",
      },
      {
        q: "Will Sthamly check if a name is free?",
        a: "No. Sthamly suggests ideas but cannot confirm that a name is free. Search online and official registers yourself.",
      },
    ],
  },
  {
    slug: "whatsapp-offer-poster",
    path: "/en/tools/whatsapp-offer-poster",
    title: "WhatsApp offer message and poster for shops · Sthamly",
    description:
      "Write a WhatsApp offer message in English or Hinglish. Put the product, price and date first, then share it with customers. Free on Sthamly.",
    h1: "How to write a WhatsApp offer message for your shop",
    intro:
      "A WhatsApp offer message works when customers see the product, price and end date in one glance. Sthamly writes the message and the poster text from the offer details you give.",
    steps: [
      "Write the offer: product, old and new price, and the last date.",
      "Ask Sthamly in the chat for a WhatsApp message and poster text, in English or Hinglish.",
      "Check the price and date, then send the message to your customers from your own WhatsApp.",
    ],
    example: {
      input: "Diwali sale, all steel utensils 15% off until 31 October",
      output: "Hello! Diwali sale at our shop: all steel utensils 15% off till 31 October. Message us to book yours.",
    },
    article: [
      {
        h: "What the message should say",
        p: [
          "A WhatsApp offer message needs the product, the price, the end date and where to buy in the first two lines. Customers scroll fast, so put the main offer at the top. Add your shop name so the message is clearly from you, and a phone number or address for the next step.",
          "Keep the message short. Three to five lines is usually enough. Use one emoji at most to draw the eye, and avoid writing the whole message in capital letters, which reads as shouting.",
        ],
      },
      {
        h: "Using WhatsApp status and groups",
        p: [
          "A WhatsApp status shows the offer picture for 24 hours. Use a clear image with the price in large letters, and add the same text as a caption. Keep the text readable on a small phone screen.",
          "Send offers to customers who have agreed to hear from you. Do not forward the offer to strangers or to large groups where people did not ask for it. Repeated, unwanted messages annoy people and can get your number reported.",
        ],
      },
      {
        h: "Before you send",
        p: [
          "Read the price, date and shop name once more. These are the parts most often written wrong. If a discount has conditions, such as a minimum purchase, write the condition in the message.",
          "Make sure the offer is real. A message that promises a price you cannot honour loses customers quickly. The offer you advertise should be the same offer you give at the counter.",
        ],
      },
    ],
    faqs: [
      {
        q: "Does Sthamly send the message for me?",
        a: "No. Sthamly writes the message and poster text. You send it yourself from your WhatsApp.",
      },
      {
        q: "How long should an offer message be?",
        a: "Three to five short lines is usually enough: the offer, the price, the date and how to order.",
      },
      {
        q: "Can I use the same text on Facebook or Instagram?",
        a: "Yes. The same text works for a WhatsApp status, a Facebook post or an Instagram post. Adjust the length for each.",
      },
    ],
  },
  {
    slug: "instagram-caption",
    path: "/en/tools/instagram-caption",
    title: "Instagram captions in English and Hindi · Sthamly",
    description:
      "Write Instagram captions and hashtags for your shop or product in English, Hindi or Hinglish. Simple steps and examples. Try Sthamly free.",
    h1: "How to write Instagram captions for your shop",
    intro:
      "A good caption tells the viewer what they are looking at and why it matters. Sthamly writes captions and hashtags in English, Hindi or Hinglish, based on your product and your shop.",
    steps: [
      "Tell Sthamly the product, the offer if any, and the tone you want, such as friendly or formal.",
      "Ask for 2 or 3 caption options and 5 to 10 hashtags.",
      "Pick one, change it to sound like you, and post it with a clear photo.",
    ],
    example: {
      input: "Handmade wooden toys for children aged 2 to 5, friendly tone",
      output: "Playtime, made simple. Our handmade wooden toys are sturdy and colourful, made for little hands. Message us to order.",
    },
    article: [
      {
        h: "How a caption works",
        p: [
          "A caption should explain what is in the photo and why it matters to the viewer. Start with the most useful line, because that is what people read before they tap 'more'. Then add one or two lines with details such as size, price or the offer, and end with a clear next step, such as 'message us to order'.",
          "Write in the voice you use with your customers. A friendly, simple tone usually works better for a local shop than heavy marketing language. Short sentences are easier to read on a phone.",
        ],
      },
      {
        h: "Choosing hashtags",
        p: [
          "Use 5 to 10 hashtags that match the product and your city. Mix a few popular tags with some local ones, such as the name of your area or market. Avoid tags that have nothing to do with your post, because viewers see that as spam.",
          "Do not copy another seller's full caption and hashtag list. Write your own caption, and change the hashtags to match your product. Save the tags that worked well, and reuse them with small changes.",
        ],
      },
      {
        h: "Matching the photo and the caption",
        p: [
          "The caption should describe the photo, not hide it. If the photo shows a plain cotton kurti, do not call it silk. Misleading captions bring complaints, and complaints hurt your shop more than a small drop in likes.",
          "If your product copies a famous brand, do not use the brand's name or logo in the caption or hashtags. Describe your own product in your own words. Check the price, offer and delivery details before you post.",
        ],
      },
    ],
    faqs: [
      {
        q: "How many hashtags should I use?",
        a: "Around 5 to 10 relevant hashtags are usually enough. Too many unrelated tags can look like spam.",
      },
      {
        q: "Can Sthamly write captions in Hindi?",
        a: "Yes. Ask for Hindi, Hinglish or English. You can also ask for a mix.",
      },
      {
        q: "Will these captions get more likes?",
        a: "No tool can promise likes or reach. A clear photo, a regular posting time and a real offer usually matter more than the caption alone.",
      },
    ],
  },
  {
    slug: "shop-ad",
    path: "/en/tools/shop-ad",
    title: "Shop advertisement text in English · Sthamly",
    description:
      "Write short ad text for a shop board, pamphlet or local notice in English or Hinglish. Share your shop details and get simple text.",
    h1: "How to write shop advertisement text",
    intro:
      "A shop board or pamphlet has only a few seconds to catch attention. Sthamly helps you write short, clear advertisement text for boards, pamphlets and local notices, in English or Hinglish.",
    steps: [
      "Write your shop name, what you sell, your area, and your opening hours.",
      "Ask Sthamly for short text for a board and a pamphlet, in English or Hinglish.",
      "Read the text aloud, check the phone number and address, then print or share it.",
    ],
    example: {
      input: "Tea and snacks shop near the railway gate, open 7 AM to 10 PM",
      output: "Fresh Tea and Snacks near the Railway Gate. Open 7 AM to 10 PM. Come, sit, enjoy!",
    },
    article: [
      {
        h: "Keep board text short",
        p: [
          "A board is read from across the road, often while someone is walking or riding past. Keep the text to the shop name and one line about what you sell. A line such as 'Fresh Tea and Snacks, Open 7 AM to 10 PM' is easier to read than a long list of items.",
          "Use large letters for the most important words, and leave space around the text. Too many colours or fancy fonts make the board harder to read. A simple, high-contrast board works better than a crowded one.",
        ],
      },
      {
        h: "What to leave out",
        p: [
          "Avoid claims you cannot back up, such as 'best in the city' or 'cheapest anywhere', unless you can prove them. Misleading ads lead to complaints, and customers quickly notice when a claim is not true.",
          "Do not put several phone numbers on one board, and avoid writing full terms and conditions on a small pamphlet. If a discount has conditions, keep them short and clear, and make sure the same offer is available at the shop.",
        ],
      },
      {
        h: "Write for the place",
        p: [
          "A board, a pamphlet and a local WhatsApp message each need different text. A board is seen for a second, a pamphlet can be read at home, and a WhatsApp message can include more detail and a map link.",
          "Use the words your local customers use every day. A simple local phrase can feel more familiar than formal language. Check spelling carefully, because a small mistake on a printed board stays there for months.",
        ],
      },
    ],
    faqs: [
      {
        q: "How many words should a board have?",
        a: "Keep it to a few words: one line for the shop name and one line for what you sell. Long text is hard to read from a distance.",
      },
      {
        q: "Can Sthamly make the poster design too?",
        a: "Sthamly writes the text and gives layout suggestions. The design is finished in your editor or by a print shop.",
      },
      {
        q: "Do I need to put a licence number on an ad?",
        a: "This depends on your business and local rules. Sthamly does not give legal advice, so check with your local authority.",
      },
    ],
  },
  {
    slug: "meesho-title-generator",
    path: "/en/tools/meesho-title-generator",
    title: "Meesho title generator in English · Sthamly",
    description:
      "Create a clear Meesho product title in English or Hinglish with the right keywords, size and colour. Simple steps and examples. Try Sthamly free.",
    h1: "Meesho title generator in English",
    intro:
      "The product title is the first thing a buyer reads in Meesho search. Sthamly creates a clear title with the main keyword, size, colour and key feature, from the details you give.",
    steps: [
      "Write the product name, colour, size range and one main feature.",
      "Ask Sthamly for 3 title options in English or Hinglish.",
      "Pick the title that matches your product, and check the size and colour before you save it.",
    ],
    example: {
      input: "Steel water bottle, silver, 1 litre, leak-proof, for office",
      output: "Silver Steel Water Bottle 1 Litre, Leak-Proof, for Office and School",
    },
    article: [
      {
        h: "What a good title includes",
        p: [
          "A strong Meesho title names the product clearly, adds the most useful feature, and shows size or colour where it matters. Buyers search with words like 'kurti', 'cotton' or 'water bottle', so these words should appear early in the title. Keep the title readable. A buyer should understand it in one glance.",
          "Use the order that suits your product: product type, then key feature, then size or colour. For example, 'Silver Steel Water Bottle 1 Litre, Leak-Proof, for Office' gives the product, capacity, feature and use in one line.",
        ],
      },
      {
        h: "Keywords without stuffing",
        p: [
          "Keyword stuffing means packing many unrelated words into the title. It makes the title hard to read and can confuse the search system. Choose two or three keywords that truly match the product, and let the rest of the title describe it naturally.",
          "Do not use brand names you do not own, and do not add words such as 'original' or 'best quality' unless they are true for your product. Stick to facts a buyer can check when the product arrives.",
        ],
      },
      {
        h: "Checking the title",
        p: [
          "Compare the title with the product photo and the size chart. If the title says 'XL' but you only sell 'M' and 'L', fix it before you publish. Mismatched titles lead to returns.",
          "Give every product its own title. Copying one title to many different designs confuses buyers and makes your listings look careless. Ask Sthamly for three options, then choose the one that is clearest to you.",
        ],
      },
    ],
    faqs: [
      {
        q: "How long should a Meesho title be?",
        a: "Keep it short and clear. Put the most important words first: product, key feature, size or colour. Check Meesho's own guidance for any limits.",
      },
      {
        q: "Can I use the same title for different products?",
        a: "Avoid it. Each product should have its own title that matches its photos and details.",
      },
      {
        q: "Does a good title guarantee sales?",
        a: "No. A title helps buyers find and understand the product, but price, photos, reviews and delivery also matter.",
      },
    ],
  },
  {
    slug: "product-photo-white-background",
    path: "/en/tools/product-photo-white-background",
    title: "White background for product photos · Sthamly",
    description:
      "How to give your product photo a clean white background. Tips for taking the photo, and how to clean the background with Sthamly, step by step.",
    h1: "How to make a white background for product photos",
    intro:
      "Product photos with a white background look clean and professional on marketplaces. Buyers focus on the product, not the room behind it. Sthamly can help clean the background of your photo.",
    steps: [
      "Open the photo and listing page in Sthamly and upload your product photo.",
      "Choose the white background option and look at the result.",
      "Check the edges, shadow and colour. If needed, try again or take a new photo.",
    ],
    example: {
      input: "Steel bottle on a table, coloured curtain behind it",
      output: "Steel bottle on a clean white background, with a soft shadow underneath",
    },
    article: [
      {
        h: "Why white backgrounds help",
        p: [
          "A white background makes a product look clean and separate from its surroundings. When the background is calm, the buyer's attention goes straight to the product. This makes the item look larger, more professional and more trustworthy. Many marketplaces show white or light backgrounds neatly, so this style fits well in a listing.",
          "Small sellers often shoot photos in front of a bed, a room wall or a bright cloth. These backgrounds compete with the product. A white background removes that problem and makes editing and comparing photos much easier.",
        ],
      },
      {
        h: "How to take a good photo",
        p: [
          "Good photos start with good light. A spot near a window, with soft daylight, usually works best. Avoid harsh sunlight, which creates strong, hard shadows. Hold the phone steady and shoot the product straight on.",
          "Place a sheet of white paper or a white cloth behind the product. This gives a clean background that is easy to edit later, and it helps the product stand out in the frame.",
        ],
      },
      {
        h: "Checking after the background changes",
        p: [
          "After the background changes, look carefully at the edges. Hair, thread and thin parts can get cut off. Check the colour too, because some edits shift the product's true shade. Compare the final photo with the real item.",
          "Look at the final photo at full size on your phone. If something looks wrong, try again or take a new photo. A slightly soft shadow under the product makes it look like it is resting on a surface, which often looks more natural than no shadow at all.",
        ],
      },
    ],
    faqs: [
      {
        q: "Can I do this with a basic phone camera?",
        a: "Yes. Most phones take a good enough photo for this. Focus on light and a plain background.",
      },
      {
        q: "Can background removal change the product colour?",
        a: "It can. Compare the final photo with the real product, especially for clothes and bright colours.",
      },
      {
        q: "Is my photo kept private?",
        a: "Your photo stays yours. You use it for your shop and listings. For how uploads are stored and deleted, see the privacy policy.",
      },
    ],
  },
  {
    slug: "shop-offer-poster",
    path: "/en/tools/shop-offer-poster",
    title: "Shop offer poster maker in English · Sthamly",
    description:
      "How to make a shop offer poster in English or Hinglish. Write the product, price and date clearly, with simple colour tips. Try Sthamly free.",
    h1: "How to make an offer poster for your shop",
    intro:
      "An offer poster has one job: show at a glance what is cheaper, how much cheaper and until when. Sthamly helps you write short, clear poster text and layout ideas from your offer details.",
    steps: [
      "Write the offer: product, old and new price, and the last date.",
      "Ask Sthamly in the chat for poster text and colour ideas, in English or Hinglish.",
      "Put the text in your phone editor or a print shop's design, then check the price and date again.",
    ],
    example: {
      input: "Rice bags 10% off this weekend only, Sharma General Store",
      output: "Rice Bags 10% OFF, This Weekend Only! Sharma General Store. Visit us today.",
    },
    article: [
      {
        h: "What the poster should say",
        p: [
          "An offer poster has one job: to show what is cheaper, how much cheaper and until when. Write the product name in the largest letters, such as 'Sugar ₹50 per kg'. Put the end date below it in smaller letters, and add the shop name and a phone number.",
          "Keep the text to three or four lines. Customers read a poster for a few seconds while they walk past. If you need to show an old price, strike it through or show it in smaller letters, so the new price stands out.",
        ],
      },
      {
        h: "Colours and lettering",
        p: [
          "Use high contrast: white or yellow letters on a dark background, or dark letters on a light background. Limit yourself to three colours. Too many colours make the poster look busy and slow down how fast it is read.",
          "Choose bold, simple letters that can be read from a distance. Avoid decorative fonts that look nice on a screen but are hard to read on a board.",
        ],
      },
      {
        h: "Before you print",
        p: [
          "Check the price, date, shop name and phone number twice. These are the details most often written wrong, and a wrong price on a printed poster is hard to fix.",
          "Make sure the offer is real and its terms are clearly written, such as 'while stocks last' or 'on purchases above ₹500'. A misleading offer damages trust, and trust brings customers back.",
        ],
      },
    ],
    faqs: [
      {
        q: "Does Sthamly make the final poster file?",
        a: "Sthamly writes the poster text and gives layout suggestions. You can finish the design in your phone's editor or at a print shop.",
      },
      {
        q: "How many times should I write the date?",
        a: "Once, clearly, in the place people look first.",
      },
      {
        q: "Is the poster only for the shop wall?",
        a: "No. The same text can be used in a WhatsApp message, a Facebook post or an Instagram post.",
      },
    ],
  },
  {
    slug: "whatsapp-payment-reminder",
    path: "/en/tools/whatsapp-payment-reminder",
    title: "WhatsApp payment reminder, polite message · Sthamly",
    description:
      "How to send a polite WhatsApp payment reminder to a customer in English or Hinglish. Right timing, right words and what to avoid. Free on Sthamly.",
    h1: "How to send a WhatsApp payment reminder",
    intro:
      "Asking for money that is owed is never easy. The right words keep the customer comfortable and help you get paid on time. Sthamly writes a polite, clear message for you to send from your own WhatsApp.",
    steps: [
      "Write the customer's name, the amount due, the last payment date and the payment method.",
      "Ask Sthamly in the chat for 2 or 3 polite messages, in English, Hindi or Hinglish.",
      "Read the message, check the amount and date, then send it yourself from your WhatsApp.",
    ],
    example: {
      input: "Ramesh ji, Rs 800, due by 25 November, UPI",
      output: "Hello Ramesh ji, your payment of ₹800 is pending. If you can pay by 25 November through UPI, thank you.",
    },
    article: [
      {
        h: "Why a polite reminder works",
        p: [
          "A payment reminder is meant to keep the customer relationship going, not to embarrass the customer. A customer who buys from you today may buy again tomorrow. So the message should be respectful and grateful, with no threats or angry words.",
          "Many customers simply forget. A clear, friendly reminder is often enough to get the payment. When the message is polite, the customer finds it easy to reply and say when they will pay.",
        ],
      },
      {
        h: "What to write in the message",
        p: [
          "Include the customer's name, the amount due, the payment date and the payment method, such as UPI or cash. Keep the message short so the customer can read it in one go. End with a thank you.",
          "Check the amount and date against your own ledger before you send. A wrong amount in a reminder causes confusion and can make the customer feel the reminder is unfair.",
        ],
      },
      {
        h: "When to send, and what to avoid",
        p: [
          "Sending the reminder a day or two after the due date, rather than very early in the morning or late at night, is usually a good idea. Do not send messages every day. One or two polite reminders a week is enough.",
          "Never post a customer's dues in a group, and do not share their payment details with anyone else. Do not message a customer who has asked you to stop. If the matter becomes serious, talk to the customer directly, and speak to a lawyer before taking any legal step.",
        ],
      },
    ],
    faqs: [
      {
        q: "Does Sthamly send the message for me?",
        a: "No. Sthamly writes the message. You send it yourself from your WhatsApp.",
      },
      {
        q: "What if the customer does not pay?",
        a: "Start with a polite reminder, then talk to the customer directly. For legal steps, speak to a lawyer. Sthamly does not give legal advice.",
      },
      {
        q: "Can I write the reminder in English?",
        a: "Yes. Ask for English, Hindi or Hinglish, whichever your customer understands best.",
      },
    ],
  },
  {
    slug: "quantum-lab-honest",
    path: "/en/tools/quantum-lab-classical-vs-quantum",
    title: "Quantum Lab: classical vs quantum-inspired results · Sthamly",
    description:
      "QUBO, SQA and classical solvers (CP-SAT, SA) compared on verified benchmarks. In our tests, the quantum-inspired SQA has not yet beaten classical solvers.",
    h1: "Quantum Lab: does the quantum-inspired method beat classical solvers?",
    intro:
      "In Sthamly's Quantum Lab we solved QUBO problems with a quantum-inspired method (SQA) and with classical methods (CP-SAT and simulated annealing), then compared them. The result is clear: so far the quantum-inspired method has not beaten a classical solver. The full comparison is below.",
    steps: [
      "Open the Business or Logistics tab and enter your budget, items or delivery stops.",
      "Open the Quantum Lab card to read about QUBO and the classical versus quantum-inspired comparison.",
      "For everyday work, trust the classical solver results, and treat the quantum method as an experiment.",
    ],
    example: {
      input: "A budget of Rs 500 with 4 items (price and value)",
      output: "CP-SAT gives the best choice and proves it is the best. The quantum-inspired method ties with it or falls behind.",
    },
    faqs: [
      {
        q: "Is Sthamly's quantum engine faster or better than classical methods?",
        a: "No. In our tests CP-SAT was the best on knapsack with 200 items. The quantum-inspired SQA, after tuning, did slightly better than simulated annealing but stayed behind CP-SAT. In job-shop scheduling CP-SAT proved every test case optimal.",
      },
      {
        q: "Can I run this problem on a real quantum computer?",
        a: "Real quantum hardware does not run inside the Sthamly app. Individuals can get free time on IBM Quantum's Open Plan (10 minutes every 28 days), and a D-Wave account gives access to its annealer. These limits are for experiments.",
      },
    ],
    article: [
      {
        h: "What is QUBO?",
        p: [
          "QUBO (Quadratic Unconstrained Binary Optimization) writes each decision as yes or no (0 or 1), and the total cost comes from products of pairs of these decisions. Choosing items for a budget, the order of a route, and splitting work between machines can all be written this way.",
          "A QUBO can be solved on a real quantum annealer, or with classical methods that imitate one, such as simulated quantum annealing (SQA). There is no magic in this: it is one form that many methods can solve.",
        ],
      },
      {
        h: "What we tested",
        p: [
          "Knapsack (best choice within a budget): we checked n=16 against brute force. At n=200 we used CP-SAT as the reference. After tuning, SQA beat simulated annealing but stayed behind CP-SAT.",
          "TSP routing: in QUBO form, SQA had an average gap of about 12%, while simulated annealing had about 0.17%. Simple methods such as 2-opt also beat SQA.",
          "Partition and job-shop scheduling: on partition, simulated annealing was right in every case and SQA in 97.5% of cases. On 10 jobs by 5 machines, simulated annealing was about 0.3% above the best time, and CP-SAT was optimal in every case.",
          "We repeated the checks on new instances with several seeds. SQA again beat simulated annealing, but CP-SAT remained the best.",
        ],
      },
      {
        h: "What the research says",
        p: [
          "Some recent papers, such as arXiv 2602.11895 on rider-order assignment, report that classical solvers were better in both runtime and quality, and they do not claim a quantum advantage. IBM and Vanguard reported that a hybrid quantum method matched local search and did not beat a classical solver such as CPLEX.",
          "This does not mean there will never be an advantage. It means the evidence is not there yet, so Sthamly uses classical solvers for today's work.",
        ],
      },
      {
        h: "What Sthamly uses today",
        p: [
          "For the best stock within a budget, Sthamly uses exact dynamic programming and CP-SAT-style methods. For delivery routes it uses nearest-neighbour and 2-opt on straight-line distance, not road distance. For work and machine schedules it uses greedy scheduling and seeded simulated annealing.",
          "The Quantum Lab shows these same problems and results, so you can see how the quantum-inspired method works and where it falls short.",
        ],
      },
    ],
  },
];

export function findToolPageEn(slug: string | undefined): ToolPageDef | undefined {
  if (!slug) return undefined;
  return TOOL_PAGES_EN.find((t) => t.slug === slug);
}

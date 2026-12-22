// Sthamly: 6 English public pages (Google sitelinks ke liye). Copy sirf wahi kehti hai jo app mein sach mein hai.
// Koi company, saal, founder ya marketplace ka daava nahi. Title aur description lib/seo.ts ke PAGES_EN mein hain.

import type { SitelinkContent } from "./SitelinkPage";
import { BOOSTER_COPY, PLAN_COPY, RENEW_EN } from "../lib/plansText";

// Pricing page ki monthly lines: rozana kharch, credits, tasveer, agent, renewal.
function monthlyLines(id: "basic" | "pro" | "super"): string[] {
  const c = PLAN_COPY[id];
  return [c.daily.monthly, ...c.benefits, c.agentLine, RENEW_EN.monthly];
}

export const CREATE_AGENT_EN: SitelinkContent = {
  h1: "Create Your Own AI Agent",
  intro:
    "Make an AI agent for your own work. Give it a name, tell it what to do, choose the apps it may use and chat with it in Hindi, Hinglish or English.",
  sections: [
    {
      h2: "What you set up",
      p: "Creating an agent takes a few fields. You can change all of them later.",
      list: [
        "Name: what your agent is called, for example Shop listing helper.",
        "Instructions: what the agent should do and how it should answer. You can edit them any time.",
        "Tools and apps: choose the tools it can use. Only the apps you pick are used by that agent.",
        "Language: the language it replies in.",
        "Starter prompts: ready-made questions that show up in the chat for a one-tap start.",
      ],
    },
    {
      h2: "Share it with friends",
      p: "Every agent has a share link, and you can also send it on WhatsApp. A friend who opens the link can add their own copy of the agent. Your apps and data do not go with it.",
    },
    {
      h2: "Start free",
      p: "Create an account and make your first agent on the free plan. Paid plans give more credits.",
      to: "/en/pricing",
      linkText: "See pricing and plans",
    },
  ],
};

export const EXPLORE_AGENTS_EN: SitelinkContent = {
  h1: "Explore AI Agents on Sthamly",
  intro:
    "Start with the General agent, then create agents of your own. Here is what you can use today and what you can build.",
  sections: [
    {
      h2: "General agent",
      p: "Ask anything, get a letter drafted, send a photo and ask about it, or read the day's top news. It understands Hindi, Hinglish and English.",
      to: "/chat",
      linkText: "Open the General agent",
    },
    {
      h2: "Your own agents",
      p: "Create an agent for a job you repeat, such as a legal helper, a study helper or a shop listing helper. Each agent keeps its own instructions, tools and starter prompts.",
      to: "/en/create-ai-agent",
      linkText: "Create an AI agent",
    },
    {
      h2: "Agents that use your apps",
      p: "Connect apps such as Gmail, Google Calendar and Google Sheets. An agent can then check your inbox or write rows in a sheet for you. Before it changes something, it asks you to confirm.",
      to: "/en/how-it-works",
      linkText: "See how it works",
    },
    {
      h2: "Photos, listings and posts",
      p: "Clean up product photos, write product listings and shop ads, and get captions and Reels scripts.",
      to: "/en/work",
      linkText: "The AI agent for work",
    },
  ],
};

export const HOW_IT_WORKS_EN: SitelinkContent = {
  h1: "How Sthamly Works",
  intro: "Sthamly is simple to start: sign in, ask in your own words, and let your agent do the work.",
  sections: [
    {
      h2: "1. Sign in",
      p: "Continue with Google or with your email. Some features also work before you log in.",
    },
    {
      h2: "2. Ask, or create an agent",
      p: "Type your question or task the way you would say it. For work you repeat, create your own agent with a name, instructions and starter prompts.",
      to: "/en/create-ai-agent",
      linkText: "Create an AI agent",
    },
    {
      h2: "3. Connect your apps",
      p: "Link apps such as Gmail, Google Calendar and Google Sheets, and ask for the work in plain words. If a request changes something in an app, such as sending an email, Sthamly asks you to confirm first.",
    },
    {
      h2: "4. Credits and plans",
      p: "Chats and images use credits. Free accounts get some credits to try Sthamly, and paid plans give more every month.",
      to: "/en/pricing",
      linkText: "Pricing and plans",
    },
  ],
};

export const BUSINESS_EN: SitelinkContent = {
  h1: "AI Agents for Business",
  intro:
    "Sthamly helps shops, small businesses, creators and teams save time on everyday work, in Hindi, Hinglish or English.",
  sections: [
    {
      h2: "Everyday business tasks",
      p: "Product listings, shop ads and polite payment reminders for your customers.",
      to: "/en/work",
      linkText: "The AI agent for work",
    },
    {
      h2: "Content and product photos",
      p: "Reels scripts, captions, YouTube titles and product photos on a clean white background.",
      to: "/en/studio",
      linkText: "Studio",
    },
    {
      h2: "An agent for your own process",
      p: "Write your instructions once and reuse them. Share the agent link so a colleague can add their own copy.",
      to: "/en/create-ai-agent",
      linkText: "Create an AI agent",
    },
    {
      h2: "Work inside your apps",
      p: "Connect Gmail, Google Calendar and Google Sheets so an agent can handle routine steps for you.",
    },
    {
      h2: "Team and Enterprise",
      p: "For teams and larger organisations. Talk to us about seats, onboarding and support.",
      to: "/contact",
      linkText: "Contact sales",
    },
  ],
};

export const PRICING_EN: SitelinkContent = {
  h1: "Pricing and Plans",
  intro:
    "Start free. Move to a paid plan when you need more credits. Payments on the Plans page are made by UPI or card.",
  sections: [
    { h2: "Free · ₹0", p: "To get started.", list: PLAN_COPY.free.benefits },
    { h2: "Basic · ₹299 a month", p: "Everyday small tasks.", list: monthlyLines('basic') },
    { h2: "Pro · ₹499 a month", p: "Most popular, for daily work.", list: monthlyLines('pro') },
    { h2: "Super · ₹1,499 a month", p: "More work, more credits.", list: monthlyLines('super') },
    { h2: BOOSTER_COPY.title, p: `${BOOSTER_COPY.note}.` },
    {
      h2: "Team and Enterprise",
      p: "For teams and larger organisations. Talk to us directly.",
      to: "/contact",
      linkText: "Contact sales",
    },
    {
      h2: "Choose a plan",
      p: "Log in to pick a plan, apply a promo code or buy a booster.",
      to: "/plans",
      linkText: "Open the Plans page",
    },
  ],
};

export const ABOUT_EN: SitelinkContent = {
  h1: "About Sthamly",
  intro:
    "Sthamly is an AI agent creation platform. Your AI Agent, Just a Name Away: create your own agents, connect your apps and work in Hindi, Hinglish or English.",
  sections: [
    {
      h2: "What Sthamly does",
      p: "You can chat with the General agent, create agents of your own, connect apps such as Gmail, Google Calendar and Google Sheets, and get product photos, listings and posts made.",
      to: "/en/explore-ai-agents",
      linkText: "Explore AI agents",
    },
    {
      h2: "Who it is for",
      p: "Individuals, creators, students, startups and businesses in India.",
    },
    {
      h2: "Languages",
      p: "Hindi, Hinglish and English. Switching the language changes the whole app.",
    },
    {
      h2: "Contact",
      p: "Write to info@sthamly.com or message us on WhatsApp at 7266088920.",
      to: "/contact",
      linkText: "Contact page",
    },
  ],
};

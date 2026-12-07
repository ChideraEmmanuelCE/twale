export type QuestionTopic = { anchor: string; topic: string }

const topics: QuestionTopic[] = [
  { anchor: "what is twale", topic: "Twale and its purpose" },
  { anchor: "how does twale work", topic: "the Twale delivery process" },
  { anchor: "why is it called twale", topic: "the meaning of the Twale name" },
  { anchor: "is twale a courier", topic: "Twale as a logistics service" },
  { anchor: "who can use twale", topic: "who Twale is designed for" },
  { anchor: "business account", topic: "a Twale business account" },
  { anchor: "driver account", topic: "a Twale driver account" },
  { anchor: "recipient account", topic: "the parcel recipient role" },
  { anchor: "route matching", topic: "Twale route matching" },
  { anchor: "why use twale", topic: "the benefits of using Twale" },
  { anchor: "interstate delivery", topic: "interstate parcel delivery" },
  { anchor: "where does twale operate", topic: "Twale service coverage" },
  { anchor: "how much does twale cost", topic: "Twale delivery pricing" },
  { anchor: "is price negotiable", topic: "delivery price negotiation" },
  { anchor: "when do i pay", topic: "when to pay for a Twale delivery" },
  { anchor: "is my money safe", topic: "payment safety on Twale" },
  { anchor: "what can i send", topic: "items accepted for delivery" },
  { anchor: "what cannot i send", topic: "prohibited and restricted parcels" },
  { anchor: "how to package parcel", topic: "parcel packaging requirements" },
  { anchor: "tracking number", topic: "shipment tracking references" },
  { anchor: "does twale have live tracking", topic: "live parcel and driver tracking" },
  { anchor: "proof of delivery", topic: "proof of delivery and handover" },
  { anchor: "driver privacy", topic: "driver and customer privacy" },
  { anchor: "driver requirements", topic: "driver onboarding and verification requirements" },
  { anchor: "driver earnings", topic: "how drivers earn on Twale" },
  { anchor: "declare journey", topic: "declaring a driver journey" },
  { anchor: "can driver choose parcel", topic: "driver parcel selection and acceptance" },
  { anchor: "what happens if delivery fails", topic: "failed delivery handling" },
  { anchor: "lost parcel", topic: "lost, missing or damaged parcels" },
  { anchor: "cancel booking", topic: "shipment cancellation and returns" },
  { anchor: "business bulk shipments", topic: "bulk shipments for businesses" },
  { anchor: "does twale work outside nigeria", topic: "international delivery availability" },
  { anchor: "does twale have an app", topic: "Twale mobile applications" },
  { anchor: "is twale available now", topic: "current Twale service availability" },
  { anchor: "demo mode", topic: "demo data and showcase mode" },
  { anchor: "sign up", topic: "registration and signing in" },
  { anchor: "why business account", topic: "choosing the correct account type" },
  { anchor: "operations team", topic: "Twale Operations and human support" },
  { anchor: "does twale assist book parcel", topic: "what Twale Assist can do" },
  { anchor: "twale assist", topic: "the Twale Assist knowledge assistant" },
  { anchor: "what if assistant wrong", topic: "incorrect answers and Assist feedback" },
  { anchor: "network problem", topic: "network problems and offline use" },
  { anchor: "contact twale", topic: "contacting official Twale support" },
  { anchor: "why verified drivers", topic: "driver verification and safety" },
  { anchor: "can i send fragile item", topic: "fragile and valuable parcel handling" },
  { anchor: "delivery time", topic: "delivery estimates and arrival times" },
  { anchor: "driver sees recipient", topic: "what delivery drivers can see" },
  { anchor: "how is twale different from bus park", topic: "how Twale differs from traditional parcel handoffs" },
  { anchor: "can i trust twale", topic: "trust and parcel security on Twale" },
  { anchor: "what should i do first", topic: "getting started with Twale" }
]

const templates = [
  "what is {topic}",
  "what does {topic} mean",
  "how does {topic} work",
  "can you explain {topic}",
  "tell me about {topic}",
  "i need help with {topic}",
  "please explain {topic}",
  "how do i use {topic}",
  "what should i know about {topic}",
  "why is {topic} important",
  "what happens with {topic}",
  "how can i get help with {topic}",
  "where do i find information about {topic}",
  "who is responsible for {topic}",
  "what are the steps for {topic}",
  "can you guide me through {topic}",
  "i have a question about {topic}",
  "i do not understand {topic}",
  "give me details about {topic}",
  "what should i do about {topic}"
] as const

/** 50 product topics × 20 natural-language phrasings = 1,000 searchable question variants. */
export const generatedQuestionCount = topics.length * templates.length

export function getQuestionVariants(anchor: string): string[] {
  const topic = topics.find(item => item.anchor === anchor)?.topic
  if (!topic) return []
  return templates.map(template => template.replace('{topic}', topic))
}

export const questionBankTopics = topics

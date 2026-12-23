import { env } from "../../config";

const DISCLAIMER =
  "This information is general education, not medical advice. Always consult a qualified healthcare professional for your personal situation.";

const rules: Array<{ pattern: RegExp; answer: string }> = [
  {
    pattern: /(eligib|eligible|age|weight|requirement|qualif)/i,
    answer:
      "To donate whole blood, you generally need to be at least 18 years old (16–17 with consent in some regions), weigh at least 50 kg, be in good health, and meet hemoglobin and interval requirements. If you have had recent surgery, vaccination, pregnancy, or certain medical conditions, check with a blood bank first. " + DISCLAIMER,
  },
  {
    pattern: /(prep|eat|food|hydrat|sleep|before|medication)/i,
    answer:
      "Before donating, eat a normal meal and stay hydrated in the hours before your appointment. Avoid an empty stomach, and skip alcohol for at least 24 hours. Bring your ID or passport and any medication list if asked. Get enough sleep the night before. " + DISCLAIMER,
  },
  {
    pattern: /(process|step|happens|procedure|needle|how.*donat)/i,
    answer:
      "The donation usually includes a registration and mini-physical (questionnaire, blood pressure, hemoglobin), a short arm-clean and needle placement, roughly 350–450 ml of whole blood taken in 5–10 minutes, then 10–15 minutes of rest with a snack and drink. Whole blood donation typically takes 30–45 minutes in total. " + DISCLAIMER,
  },
  {
    pattern: /(after|recovery|care|drink|exercise|lift|bruise)/i,
    answer:
      "After donating, keep the pressure bandage on for a few hours, avoid heavy lifting or strenuous exercise for the rest of the day, and drink extra fluids. A small bruise or sore spot is normal; seek care if you feel dizzy, faint, or notice unusual swelling. " + DISCLAIMER,
  },
  {
    pattern: /(blood type|bloodgroup|blood group|universal|compatib|compatible)/i,
    answer:
      "O negative is often called the universal donor for red blood cells, while AB positive is often a universal recipient. Compatibility depends on the component being transfused (red cells, plasma, platelets), so staff match donor and recipient carefully. " + DISCLAIMER,
  },
  {
    pattern: /(platelet|plasma|component|apheresis)/i,
    answer:
      "Platelets and plasma can be collected through apheresis, where blood is drawn, components are separated, and the rest is returned. It usually takes longer than whole blood and has its own eligibility criteria. " + DISCLAIMER,
  },
  {
    pattern: /(interval|wait|again|frequent|how often)/i,
    answer:
      "Donation intervals depend on the component and country rules; for whole blood many centers allow a donation every 8–12 weeks. Follow the blood center's guidance and your own health status before returning. " + DISCLAIMER,
  },
  {
    pattern: /(urgent|emergency|need|blood needed|request|help)/i,
    answer:
      "For an urgent need, contact the hospital or blood bank immediately and share the patient's blood group and location. On PulseLink, create or browse a donation request and search for matched donors so the care team can act quickly. " + DISCLAIMER,
  },
  {
    pattern: /(side effect|dizzy|faint|nausea|pain|infection|risk)/i,
    answer:
      "Common temporary effects include lightheadedness, fatigue, and a small bruise. Serious complications are rare when screening and aftercare are followed. Report persistent dizziness, fainting, fever, or swelling to staff or a healthcare professional. " + DISCLAIMER,
  },
  {
    pattern: /(thank|help|bye|great|good)/i,
    answer:
      "You're welcome! Saving lives starts with a single conversation. If you have another question about donation, eligibility, or the process, I'm here to help. " + DISCLAIMER,
  },
];

const fallback =
  "I can help with general questions about donor eligibility, preparation, the donation process, and aftercare. Please describe your question or type keywords like eligible, prepare, process, aftercare, or urgent. " + DISCLAIMER;

const localAnswer = (message: string) => {
  const rule = rules.find((entry) => entry.pattern.test(message));
  return rule?.answer ?? fallback;
};

export const chatbotService = {
  async ask(message: string) {
    const trimmed = message.trim();

    if (env.aiApiUrl && env.aiApiKey) {
      try {
        const response = await fetch(`${env.aiApiUrl.replace(/\/$/, "")}/chat/completions`, {
          method: "POST",
          headers: {
            Authorization: `Bearer ${env.aiApiKey}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            model: env.aiModel,
            temperature: 0.3,
            max_tokens: 400,
            messages: [
              {
                role: "system",
                content:
                  "You are PulseLink's blood donation assistant. Give short, accurate, general education about blood donation eligibility, preparation, the process, and aftercare. Never invent personal medical advice; always recommend consulting a healthcare professional. Do not request passwords or personal data.",
              },
              { role: "user", content: trimmed },
            ],
          }),
        });

        if (response.ok) {
          const payload = (await response.json()) as {
            choices?: Array<{ message?: { content?: string } }>;
          };
          const aiAnswer = payload.choices?.[0]?.message?.content?.trim();
          if (aiAnswer) {
            return aiAnswer.toLowerCase().includes("healthcare professional")
              ? aiAnswer
              : `${aiAnswer} ${DISCLAIMER}`;
          }
        }
      } catch {
        // Fall through to the reliable knowledge base.
      }
    }

    return localAnswer(trimmed);
  },
};
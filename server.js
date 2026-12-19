import express from "express";
import dotenv from "dotenv";
import OpenAI from "openai";

dotenv.config();
const app = express();
app.use(express.json({ limit: "200kb" }));
app.use(express.static("public"));

const apiKey = process.env.OPENAI_API_KEY;
const client = apiKey ? new OpenAI({ apiKey }) : null;

const allowedTools = new Set([
  "पाठ नियोजन", "कार्यपत्रिका", "प्रश्नपत्रिका",
  "अध्ययन स्तर", "मूल्यमापन", "शालेय अहवाल"
]);
const allowedGrades = new Set(["इयत्ता पहिली","इयत्ता दुसरी","इयत्ता तिसरी","इयत्ता चौथी"]);
const allowedSubjects = new Set(["मराठी","गणित","इंग्रजी","परिसर अभ्यास"]);

app.post("/api/generate", async (req, res) => {
  try {
    if (!client) return res.status(503).json({ error: "सर्व्हरवर OPENAI_API_KEY सेट केलेली नाही. .env फाईल तपासा." });

    const { grade, subject, tool, topic, outcome, level, count } = req.body ?? {};
    if (!allowedGrades.has(grade) || !allowedSubjects.has(subject) || !allowedTools.has(tool)) {
      return res.status(400).json({ error: "इयत्ता, विषय किंवा टूलची निवड योग्य नाही." });
    }
    if (typeof topic !== "string" || topic.length > 300 || typeof outcome !== "string" || outcome.length > 1200) {
      return res.status(400).json({ error: "घटक किंवा अध्ययन निष्पत्तीची माहिती मर्यादेत द्या." });
    }

    const prompt = `
तुम्ही महाराष्ट्रातील प्राथमिक शिक्षकांसाठी मराठी भाषेत शैक्षणिक साहित्य तयार करणारे सहाय्यक आहात.
इयत्ता: ${grade}
विषय: ${subject}
टूल: ${tool}
घटक/पाठ: ${topic || "वापरकर्त्याने घटक दिलेला नाही"}
अध्ययन निष्पत्ती: ${outcome || "योग्य अध्ययन निष्पत्ती सुचवा"}
काठिण्य पातळी: ${level || "मध्यम"}
प्रश्नसंख्या: ${count || "१०"}

सूचना:
- विद्यार्थ्यांच्या वयोगटाला अनुरूप, सोपी आणि शुद्ध मराठी वापरा.
- शिक्षकांसाठी स्पष्ट शीर्षके, क्रमांकित कृती आणि वापरण्यायोग्य मजकूर द्या.
- पाठ नियोजनात उद्दिष्टे, पूर्वज्ञान, प्रस्तावना, शिक्षक कृती, विद्यार्थी कृती, साहित्य, मूल्यमापन, स्वाध्याय समाविष्ट करा.
- कार्यपत्रिकेत प्रत्यक्ष सोडवता येतील असे प्रश्न आणि आवश्यक असल्यास उत्तरसूची द्या.
- प्रश्नपत्रिकेत गुण आणि प्रश्नांचे प्रकार स्पष्ट करा.
- अध्ययन स्तर/मूल्यमापनात निरीक्षणाधारित निकष द्या; प्रत्यक्ष पुराव्याशिवाय विद्यार्थ्याचा स्तर ठरवू नका.
- शालेय अहवालात वापरकर्त्याने न दिलेली आकडेवारी किंवा घटना बनवू नका; रिकाम्या जागा/सूचना द्या.
- अभ्यासक्रमाशी अचूक जुळण्याची खात्री नसल्यास शिक्षकाने पाठ्यपुस्तक व अधिकृत अध्ययन निष्पत्ती तपासावी असे नमूद करा.
- उत्तर व्यवस्थित Markdown स्वरूपात द्या.
`;
    const response = await client.responses.create({
      model: process.env.OPENAI_MODEL || "gpt-4.1-mini",
      input: prompt
    });
    res.json({ text: response.output_text || "उत्तर तयार झाले नाही. कृपया पुन्हा प्रयत्न करा." });
  } catch (err) {
    console.error("Generation error:", err?.message || err);
    res.status(500).json({ error: "AI कडून उत्तर मिळवताना अडचण आली. सर्व्हर लॉग तपासा किंवा थोड्या वेळाने पुन्हा प्रयत्न करा." });
  }
});

app.get("/api/health", (_req, res) => {
  res.json({ ok: true, apiConfigured: Boolean(process.env.OPENAI_API_KEY) });
});

const port = Number(process.env.PORT || 3000);
app.listen(port, () => console.log(`AI शिक्षक मित्र चालू: http://localhost:${port}`));
require('dotenv').config();
const express = require('express');
const bodyParser = require('body-parser');
const cors = require('cors');
const OpenAI = require('openai'); 

const app = express();
const port = 3000;

app.use(cors());
app.use(bodyParser.json());
app.use(express.static('public'));


const openai = new OpenAI({
    apiKey: process.env.OPENAI_API_KEY, 
});

app.post('/api/optimize-traffic', async (req, res) => {
    try {
        const { situation } = req.body; 
        const systemPrompt = `
        You are an Autonomous Traffic Control Agent. 
        You manage a city grid with 4 Sectors.
        YOUR JOB: Decide which sectors need GREEN or RED lights based on the emergency.
        RETURN JSON ONLY. Format: { "lights": { "sector1": "green", "sector2": "red", ... }, "reason": "..." }
        `;
        const completion = await openai.chat.completions.create({
            model: "gpt-4o-mini",
            messages: [
                { role: "system", content: systemPrompt },
                { role: "user", content: `CURRENT SITUATION: "${situation}"` }
            ],
            response_format: { type: "json_object" }
        });

        const text = completion.choices[0].message.content;
        console.log("AI Decision:", text); 
        res.json(JSON.parse(text));

    } catch (error) {
        console.error("AI Error:", error);
        res.status(500).json({ error: "The Traffic Agent is offline." });
    }
});

app.listen(port, () => {
    console.log(`AI Trafic Controller Server running at http://localhost:${port}`);
});
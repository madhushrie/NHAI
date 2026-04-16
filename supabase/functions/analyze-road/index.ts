import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const { imageBase64 } = await req.json();
    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) throw new Error("LOVABLE_API_KEY is not configured");

    const response = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${LOVABLE_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "google/gemini-2.5-flash",
        messages: [
          {
            role: "system",
            content: `You are an expert road safety engineer specializing in retroreflectivity analysis. Analyze the provided road image and assess the retroreflectivity condition of road markings, signs, and studs.

Return a JSON response with this exact structure:
{
  "overallScore": <number 0-100>,
  "overallGrade": "<GOOD|FAIR|POOR|CRITICAL>",
  "summary": "<2-3 sentence summary>",
  "elements": [
    {
      "type": "<road_marking|traffic_sign|road_stud|lane_divider>",
      "name": "<specific element name>",
      "score": <number 0-100>,
      "grade": "<GOOD|FAIR|POOR|CRITICAL>",
      "issue": "<description of issue or 'No issues detected'>",
      "recommendation": "<action recommendation>"
    }
  ],
  "conditions": {
    "lighting": "<daylight|night|low_light|artificial>",
    "weather": "<clear|wet|foggy|rainy>",
    "roadType": "<highway|urban|rural>"
  },
  "urgentActions": ["<list of urgent maintenance actions if any>"]
}

Be realistic and detailed. Score based on visible brightness, wear patterns, dirt coverage, and overall reflective quality. If the image doesn't show road infrastructure, still provide your best assessment noting limitations.`
          },
          {
            role: "user",
            content: [
              { type: "text", text: "Analyze this road image for retroreflectivity conditions. Provide detailed assessment of all visible reflective elements." },
              { type: "image_url", image_url: { url: imageBase64 } }
            ]
          }
        ],
        tools: [
          {
            type: "function",
            function: {
              name: "report_analysis",
              description: "Report the retroreflectivity analysis results",
              parameters: {
                type: "object",
                properties: {
                  overallScore: { type: "number", description: "Overall retroreflectivity score 0-100" },
                  overallGrade: { type: "string", enum: ["GOOD", "FAIR", "POOR", "CRITICAL"] },
                  summary: { type: "string" },
                  elements: {
                    type: "array",
                    items: {
                      type: "object",
                      properties: {
                        type: { type: "string", enum: ["road_marking", "traffic_sign", "road_stud", "lane_divider"] },
                        name: { type: "string" },
                        score: { type: "number" },
                        grade: { type: "string", enum: ["GOOD", "FAIR", "POOR", "CRITICAL"] },
                        issue: { type: "string" },
                        recommendation: { type: "string" }
                      },
                      required: ["type", "name", "score", "grade", "issue", "recommendation"]
                    }
                  },
                  conditions: {
                    type: "object",
                    properties: {
                      lighting: { type: "string" },
                      weather: { type: "string" },
                      roadType: { type: "string" }
                    },
                    required: ["lighting", "weather", "roadType"]
                  },
                  urgentActions: { type: "array", items: { type: "string" } }
                },
                required: ["overallScore", "overallGrade", "summary", "elements", "conditions", "urgentActions"]
              }
            }
          }
        ],
        tool_choice: { type: "function", function: { name: "report_analysis" } }
      }),
    });

    if (!response.ok) {
      if (response.status === 429) {
        return new Response(JSON.stringify({ error: "Rate limited. Please try again in a moment." }), {
          status: 429, headers: { ...corsHeaders, "Content-Type": "application/json" }
        });
      }
      if (response.status === 402) {
        return new Response(JSON.stringify({ error: "AI credits exhausted." }), {
          status: 402, headers: { ...corsHeaders, "Content-Type": "application/json" }
        });
      }
      const t = await response.text();
      console.error("AI error:", response.status, t);
      throw new Error("AI analysis failed");
    }

    const data = await response.json();
    const toolCall = data.choices?.[0]?.message?.tool_calls?.[0];
    
    let analysis;
    if (toolCall?.function?.arguments) {
      analysis = JSON.parse(toolCall.function.arguments);
    } else {
      // Fallback: try to parse content as JSON
      const content = data.choices?.[0]?.message?.content || "";
      const jsonMatch = content.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        analysis = JSON.parse(jsonMatch[0]);
      } else {
        throw new Error("Could not parse AI response");
      }
    }

    return new Response(JSON.stringify(analysis), {
      headers: { ...corsHeaders, "Content-Type": "application/json" }
    });
  } catch (e) {
    console.error("analyze-road error:", e);
    return new Response(JSON.stringify({ error: e instanceof Error ? e.message : "Unknown error" }), {
      status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" }
    });
  }
});

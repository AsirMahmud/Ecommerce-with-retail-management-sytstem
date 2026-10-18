import { NextRequest, NextResponse } from 'next/server';
import { callOpenRouter } from '@/lib/ai/openrouter-client';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(req: NextRequest) {
  try {
    const formData = await req.formData();
    const file = formData.get('file') as File | null;
    const mode = (formData.get('mode') as string) || 'ocr'; // 'ocr' or 'product'

    if (!file) {
      return NextResponse.json({ error: 'No image file provided' }, { status: 400 });
    }

    // Convert file to base64 data URL
    const bytes = await file.arrayBuffer();
    const buffer = Buffer.from(bytes);
    const mimeType = file.type || 'image/jpeg';
    const base64DataUrl = `data:${mimeType};base64,${buffer.toString('base64')}`;

    if (mode === 'ocr') {
      // Run OCR using multimodal vision
      const prompt = `Analyze this receipt or bill image. Extract and return JSON ONLY with this exact format:
{
  "merchant": "Merchant / store name",
  "amount": 0.00,
  "date": "YYYY-MM-DD",
  "description": "Brief summary of purchased goods/services",
  "category_suggestion": "Maintenance / Utilities / Courier / Food / Inventory Purchase / Office Supplies"
}`;

      const visionRes = await callOpenRouter({
        messages: [
          {
            role: 'user',
            content: [
              { type: 'text', text: prompt },
              { type: 'image_url', image_url: { url: base64DataUrl } },
            ],
          },
        ],
        isVision: true,
      });

      const rawContent = visionRes.choices?.[0]?.message?.content || '{}';
      let parsed = {};
      try {
        const jsonMatch = rawContent.match(/\{[\s\S]*\}/);
        if (jsonMatch) parsed = JSON.parse(jsonMatch[0]);
      } catch (e) {
        parsed = { description: rawContent };
      }

      return NextResponse.json({
        success: true,
        image_url: base64DataUrl,
        parsed_data: parsed,
      });
    }

    // Mode 'product': Return base64 URL for product creation
    return NextResponse.json({
      success: true,
      image_url: base64DataUrl,
      filename: file.name,
    });
  } catch (err: any) {
    console.error('[UploadAPI] Error:', err);
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

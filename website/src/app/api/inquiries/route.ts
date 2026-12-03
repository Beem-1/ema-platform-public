import { NextResponse } from 'next/server';

interface InquiryPayload {
  plan?: string;
  duration?: string;
  participants?: string;
  whiteLabel?: boolean;
  paymentMethod?: string;
  organization?: string;
  businessId?: string;
  poReference?: string;
  contactName?: string;
  contactEmail?: string;
  notes?: string;
  locale?: string;
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as InquiryPayload;

    const organization = (body.organization?.trim() || '').slice(0, 200);
    const contactName = (body.contactName?.trim() || '').slice(0, 200);
    const contactEmail = (body.contactEmail?.trim() || '').slice(0, 254);

    if (!organization || !contactName || !EMAIL_RE.test(contactEmail)) {
      return NextResponse.json(
        { error: 'Organization, contact name, and valid email are required.' },
        { status: 400 }
      );
    }

    const referenceId = `EMA-${new Date().getFullYear()}-${Math.random()
      .toString(36)
      .substring(2, 6)
      .toUpperCase()}`;

    const record = {
      referenceId,
      receivedAt: new Date().toISOString(),
      plan: String(body.plan || 'cloud').slice(0, 64),
      duration: String(body.duration || '12m').slice(0, 64),
      participants: String(body.participants || '').slice(0, 64),
      whiteLabel: Boolean(body.whiteLabel),
      paymentMethod: String(body.paymentMethod || 'einvoice').slice(0, 64),
      organization,
      businessId: (body.businessId?.trim() || '').slice(0, 64),
      poReference: (body.poReference?.trim() || '').slice(0, 128),
      contactName,
      contactEmail,
      notes: (body.notes?.trim() || '').slice(0, 4000),
      locale: body.locale === 'en' ? 'en' : 'fi',
    };

    const webhookUrl = process.env.INQUIRY_WEBHOOK_URL;
    if (webhookUrl) {
      try {
        const res = await fetch(webhookUrl, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(record),
        });
        if (!res.ok) {
          console.error('[EMA Hub Inquiry] Webhook returned non-2xx:', res.status);
          return NextResponse.json(
            { error: 'Failed to deliver inquiry. Please try again or email us directly.' },
            { status: 502 }
          );
        }
      } catch (webhookErr) {
        console.error('[EMA Hub Inquiry] Webhook forward failed:', webhookErr);
        return NextResponse.json(
          { error: 'Failed to deliver inquiry. Please try again or email us directly.' },
          { status: 502 }
        );
      }
    } else {
      console.info('[EMA Hub Inquiry Received]', JSON.stringify(record));
    }

    return NextResponse.json({
      ok: true,
      referenceId,
      receivedAt: record.receivedAt,
    });
  } catch {
    return NextResponse.json(
      { error: 'Invalid request payload.' },
      { status: 400 }
    );
  }
}

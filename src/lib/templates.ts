export type Inv = {
  invite_id: string; creator_name: string; campaign: string; deliverables: string;
  post_deadline: string; standard_fee: number; max_fee: number; creator_email: string;
  manager_email: string; agreed_fee?: number | null;
};

const inr = (n: number) => `INR ${Number(n).toLocaleString("en-IN")}`;
const first = (name: string) => name.split(" ")[0] || name;
const sign = "\nWarm regards,\nThe Glowleaf Creator Team\nGlowleaf Skincare, Mumbai";
const tag = (i: Inv) => `[${i.invite_id}]`;

export function invite(i: Inv) {
  return {
    subject: `${tag(i)} Collaboration invite: ${i.campaign}`,
    text: `Hi ${first(i.creator_name)},

We love your content and would like to invite you to collaborate with Glowleaf on our "${i.campaign}" campaign.

What we'd need from you:
- Deliverables: ${i.deliverables}
- Posting deadline: ${i.post_deadline}
- Fee: ${inr(i.standard_fee)}

If this works for you, just reply "Yes" and we'll lock it in. If you'd like to discuss anything, reply to this email and we'll take it from there.
${sign}`,
  };
}

export function reminder(i: Inv, offer: number) {
  return {
    subject: `${tag(i)} Reminder: ${i.campaign} collaboration`,
    text: `Hi ${first(i.creator_name)},

A quick nudge on our invitation to collaborate on "${i.campaign}" (${i.deliverables}, post by ${i.post_deadline}) at ${inr(offer)}.

Could you let us know if you're in? A short "Yes" or "No" is all we need. We'd love to have you on board.
${sign}`,
  };
}

export function clarify(i: Inv, offer: number) {
  return {
    subject: `${tag(i)} Quick clarification: ${i.campaign}`,
    text: `Hi ${first(i.creator_name)},

Thanks for getting back to us! We weren't completely sure we understood your reply, so a quick check: are you able to take on "${i.campaign}" (${i.deliverables}, post by ${i.post_deadline}) for ${inr(offer)}?

Please reply with a clear "Yes" or "No", or tell us the fee you have in mind.
${sign}`,
  };
}

export function counter(i: Inv, max: number) {
  return {
    subject: `${tag(i)} Our best offer: ${i.campaign}`,
    text: `Hi ${first(i.creator_name)},

Thank you for the honest reply. We'd really like to work with you, and we've been able to stretch to ${inr(max)} for "${i.campaign}" (${i.deliverables}, post by ${i.post_deadline}). This is the best we can offer.

If ${inr(max)} works for you, please reply "Yes" and we'll confirm right away.
${sign}`,
  };
}

export function confirmed(i: Inv, fee: number) {
  return {
    subject: `${tag(i)} Confirmed: ${i.campaign} at ${inr(fee)}`,
    text: `Hi ${first(i.creator_name)},

Wonderful, it's a deal! Here's what we've agreed:

- Campaign: ${i.campaign}
- Deliverables: ${i.deliverables}
- Posting deadline: ${i.post_deadline}
- Fee: ${inr(fee)}

We'll be in touch with product shipping and brief details shortly. Thank you for partnering with Glowleaf!
${sign}`,
  };
}

export function politeNo(i: Inv) {
  return {
    subject: `${tag(i)} Thank you: ${i.campaign}`,
    text: `Hi ${first(i.creator_name)},

Thank you for considering "${i.campaign}" and for being upfront with us. Unfortunately we can't go beyond ${inr(i.max_fee)} for this collaboration, so we'll have to pass this time.

We really admire your work and hope to collaborate on a future campaign.
${sign}`,
  };
}

export function declineAck(i: Inv) {
  return {
    subject: `${tag(i)} Thanks for letting us know`,
    text: `Hi ${first(i.creator_name)},

Thanks for letting us know. No problem at all, and we'd love to work together on a future campaign.
${sign}`,
  };
}

export function closeUnclear(i: Inv) {
  return {
    subject: `${tag(i)} Closing this invitation: ${i.campaign}`,
    text: `Hi ${first(i.creator_name)},

Since we haven't been able to confirm your interest in "${i.campaign}", we'll close this invitation for now. If you'd like to take part, just reply and we'll gladly pick it up again.
${sign}`,
  };
}

export function holding(i: Inv) {
  return {
    subject: `${tag(i)} We're reviewing your reply: ${i.campaign}`,
    text: `Hi ${first(i.creator_name)},

Thanks for your reply. You've raised a point that our brand manager needs to look at personally, so we've passed your message to her. She'll get back to you directly.
${sign}`,
  };
}

export function escalation(i: Inv, reason: string, creatorMessage: string) {
  return {
    subject: `ESCALATION [${i.invite_id}]`,
    text: `A creator reply needs your decision.

Invitation: ${i.invite_id}
Creator: ${i.creator_name} <${i.creator_email}>
Campaign: ${i.campaign}
Deliverables: ${i.deliverables}
Standard fee: ${inr(i.standard_fee)} | Approved maximum: ${inr(i.max_fee)}

Why this needs you:
${reason}

The system has NOT agreed to or declined this request. The creator has been told you will reply personally.

Creator's message:
"""
${creatorMessage.trim().slice(0, 2000)}
"""

Reply to the creator directly at ${i.creator_email} (keep "[${i.invite_id}]" in the subject so the thread stays together).`,
  };
}

export function summary(lines: string[]) {
  return {
    subject: "Creator outreach summary",
    text: `${lines.join("\n")}\n`,
  };
}

export function rejected(errors: string[]) {
  return {
    subject: "Creator outreach upload rejected - nothing was sent",
    text: `Your creator outreach file could not be processed, so no emails were sent to any creator.

Please fix the following and upload it again:

${errors.map((e) => `- ${e}`).join("\n")}
`,
  };
}

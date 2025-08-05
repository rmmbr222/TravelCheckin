# CheckIn MVP

## Quickstart

1. `python -m venv .venv && source .venv/bin/activate`
2. `pip install -r requirements.txt`
3. `npm i`
4. `cp env.example .env && edit`
5. **Setup Database (one-time):**
   - Go to Supabase Dashboard → SQL Editor
   - Copy and paste contents of `supabase/schema.sql`
   - Execute the SQL to create tables and functions
   - Or run: `python scripts/create_tables.py --check-only` to verify
6. `uvicorn backend.app.main:app --reload`
7. `npm run dev --prefix frontend`

## Deploy

1. **Push to GitHub**
   - Commit all code to a GitHub repository
   - Ensure `.env` files are in `.gitignore`

2. **Backend** → Vercel Python Project
   - Create new Vercel project, select "Python" framework
   - Connect to GitHub repository, set root directory to `/backend`
   - Add environment variables in Vercel dashboard:
     ```
     OPENAI_API_KEY=sk_...
     SUPABASE_URL=https://...
     SUPABASE_KEY=eyJ...
     GOOGLE_PLACES_API_KEY=AIza...
     TWILIO_ACCOUNT_SID=AC...
     TWILIO_AUTH_TOKEN=...
     STRIPE_SECRET_KEY=sk_...
     STRIPE_WEBHOOK_SECRET=whsec_...
     ```
   - Deploy will auto-trigger on GitHub pushes

3. **Database** → Supabase Pro Tier
   - Upgrade to Supabase Pro for production workloads
   - Enable database backups and point-in-time recovery
   - Configure row-level security policies as needed

4. **Frontend** → Vercel Next.js Project
   - Create new Vercel project, select "Next.js" framework
   - Connect to same GitHub repository, set root directory to `/frontend`
   - Add environment variables:
     ```
     NEXT_PUBLIC_SUPABASE_URL=https://...
     NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJ...
     ```
   - Deploy will auto-trigger on GitHub pushes

5. **Twilio Configuration**
   - In Twilio Console → WhatsApp → Senders
   - Set webhook URL to: `https://api.<yourdomain>.com/whatsapp/webhook`
   - Enable webhook for incoming messages
   - Test with sandbox number first

6. **Stripe Configuration**
   - In Stripe Dashboard → Webhooks
   - Add endpoint: `https://api.<yourdomain>.com/stripe/webhook`
   - Select events: `invoice.payment_succeeded`, `customer.subscription.deleted`
   - Copy webhook secret to environment variables

7. **Launch with Pilot Hotel**
   - Generate WhatsApp Business QR code
   - Share with hotel front desk and management staff
   - Train staff on dashboard usage and ticket resolution
   - Monitor unresolved tickets during initial rollout

## Estimated Monthly Costs

| Service | Tier | Cost | Notes |
|---------|------|------|--------|
| **Vercel** | Hobby | $0-20 | Free tier covers most MVP usage |
| **Supabase** | Pro | $25 | Includes 8GB database, 100GB bandwidth |
| **OpenAI API** | Pay-per-use | $10-50 | Depends on query volume (~$0.002/1k tokens) |
| **Google Places** | Pay-per-use | $5-20 | $17/1000 Nearby Search requests |
| **Twilio WhatsApp** | Pay-per-message | $0.05-0.25/msg | Varies by country, ~$0.08/msg average |
| **Stripe** | Transaction fee | 2.9% + $0.30 | Only charged on successful payments |

**Total estimated monthly cost: $65-140 for moderate usage (1000 messages, 500 API calls)**

### Cost Optimization Tips:
- Start with Vercel Free tier and upgrade as needed
- Monitor OpenAI token usage and implement caching
- Use Supabase edge functions for serverless scaling
- Implement rate limiting to prevent API abuse
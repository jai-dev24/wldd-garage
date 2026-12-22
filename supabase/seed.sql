-- WLDD Garage: example data so the UI looks real. Local dev only (`supabase db reset`).
-- These seed people have no Google identity, so nobody can sign in as them.

-- ---------- people ----------
insert into auth.users (instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
                        raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
                        confirmation_token, recovery_token, email_change_token_new, email_change,
                        email_change_token_current, phone_change, phone_change_token, reauthentication_token)
select '00000000-0000-0000-0000-000000000000', u.id, 'authenticated', 'authenticated', u.email, '', now(),
       '{"provider":"google","providers":["google"]}'::jsonb,
       jsonb_build_object('full_name', u.name), now() - interval '90 days', now(),
       '', '', '', '', '', '', '', ''
from (values
  ('11111111-1111-4111-8111-000000000001'::uuid, 'aarav.mehta@example.com',   'Aarav Mehta'),
  ('11111111-1111-4111-8111-000000000002'::uuid, 'diya.rao@example.com',      'Diya Rao'),
  ('11111111-1111-4111-8111-000000000003'::uuid, 'kabir.shetty@example.com',  'Kabir Shetty'),
  ('11111111-1111-4111-8111-000000000004'::uuid, 'meera.iyer@example.com',    'Meera Iyer'),
  ('11111111-1111-4111-8111-000000000005'::uuid, 'rohan.das@example.com',     'Rohan Das'),
  ('11111111-1111-4111-8111-000000000006'::uuid, 'sana.khan@example.com',     'Sana Khan'),
  ('11111111-1111-4111-8111-000000000007'::uuid, 'vikram.nair@example.com',   'Vikram Nair'),
  ('11111111-1111-4111-8111-000000000008'::uuid, 'ishita.ghosh@example.com',  'Ishita Ghosh')
) as u(id, email, name);

update public.profiles p set team = v.team, role = v.role, bio = v.bio
from (values
  ('11111111-1111-4111-8111-000000000001'::uuid, 'Content',      'Senior Editor',        'Runs four meme pages. Automates anything I have to do twice.'),
  ('11111111-1111-4111-8111-000000000002'::uuid, 'Growth',       'Distribution Lead',    'Cross-posting, scheduling, hashtags. If it ships, it ships everywhere.'),
  ('11111111-1111-4111-8111-000000000003'::uuid, 'Tech',         'Full-stack Engineer',  'Builds the internal stuff nobody asked for but everybody uses.'),
  ('11111111-1111-4111-8111-000000000004'::uuid, 'Design',       'Design Lead',          'Thumbnails, templates, watermarks. Pixels with opinions.'),
  ('11111111-1111-4111-8111-000000000005'::uuid, 'Partnerships', 'Brand Partnerships',   'Brand deals and the spreadsheets behind them.'),
  ('11111111-1111-4111-8111-000000000006'::uuid, 'Data',         'Analyst',              'Turns channel numbers into decisions.'),
  ('11111111-1111-4111-8111-000000000007'::uuid, 'Ops',          'Operations Manager',   'Invoices, contracts, keeping the lights on.'),
  ('11111111-1111-4111-8111-000000000008'::uuid, 'Content',      'Writer',               'Prompts, captions, and the occasional 3am shitpost.')
) as v(id, team, role, bio)
where p.id = v.id;

-- ---------- tools ----------
insert into public.tools (id, slug, name, tagline, description, type, category, tags, status,
  live_url, repo_url, readme_cache, readme_fetched_at, repo_stars, last_commit_at, demo_video_url,
  embed_html, flow_text, workflow_kind, setup_steps, access_notes, useful_for, problem_solved,
  owner_id, created_at, updated_at, last_activity_at)
values
-- 1. AI workflow: Claude skill
('22222222-2222-4222-8222-000000000001', 'caption-roaster', 'Caption Roaster',
 'Claude skill that turns a boring caption into five funnier ones, in our house voice.',
 E'Paste a draft caption and get five punchier variants, each tagged with the format it suits (reel, carousel, story).\n\nTrained on our best-performing captions from the last quarter, so it knows the difference between *wholesome chaos* and *unhinged*.',
 'ai_workflow', 'AI', array['claude','captions','writing'], 'live',
 null, null, null, null, null, null, 'https://www.loom.com/share/example-caption-roaster',
 null,
 E'---\nname: caption-roaster\ndescription: Rewrite a caption in WLDD house voice\n---\n\nYou write captions for Indian meme pages. Given a draft caption, return 5 variants:\n1. One-liner punch\n2. Relatable "me when"\n3. Hinglish\n4. Question to drive comments\n5. Unhinged wildcard\n\nKeep each under 120 characters. No hashtags.',
 'claude_skill',
 E'1. Open Claude → Settings → Skills → Upload skill.\n2. Paste the skill text above into a file called `SKILL.md` and upload it.\n3. In any chat, type "roast this caption:" followed by your draft.',
 'A Claude Team seat.', array['Content','Social'], 'Writers spending 20 minutes per caption on low-stakes posts.',
 '11111111-1111-4111-8111-000000000008', now() - interval '3 days', now() - interval '3 days', now() - interval '1 day'),

-- 2. Code: trend radar
('22222222-2222-4222-8222-000000000002', 'trend-radar', 'Trend Radar',
 'Pings #trends when an audio or format starts spiking across 200 tracked accounts.',
 E'A Python cron that samples Reels audio usage across a watchlist of accounts every 30 minutes and posts anything growing >3× day-over-day to Slack.',
 'code', 'Analytics', array['python','slack','trends','reels'], 'live',
 null, 'https://github.com/wldd-example/trend-radar',
 E'# Trend Radar\n\nSpot rising audios and formats before they peak.\n\n## How it works\n\n- Samples a watchlist every 30 min\n- Computes day-over-day growth per audio\n- Posts spikes to Slack\n\n## Run locally\n\n```bash\npip install -r requirements.txt\ncp .env.example .env\npython radar.py\n```',
 now() - interval '2 days', 14, now() - interval '2 days', null,
 null, null, null,
 E'```bash\ngit clone https://github.com/wldd-example/trend-radar\ncd trend-radar\npip install -r requirements.txt\ncp .env.example .env   # fill in SLACK_WEBHOOK_URL\npython radar.py --once\n```',
 'Needs a Slack webhook for your channel (ask Ops) and read access to the watchlist sheet.',
 array['Content','Data'], 'We kept catching trends two days late.',
 '11111111-1111-4111-8111-000000000006', now() - interval '40 days', now() - interval '2 days', now() - interval '2 days'),

-- 3. Embeddable: watermark stamper
('22222222-2222-4222-8222-000000000003', 'watermark-stamper', 'Watermark Stamper',
 'Drop an image, pick a page, get it back with the right corner watermark.',
 E'Runs entirely in your browser. Nothing is uploaded anywhere.',
 'embeddable', 'Design', array['images','watermark','branding'], 'live',
 null, null, null, null, null, null, null,
 $html$<!doctype html><html><head><meta charset="utf-8"><style>
body{font-family:system-ui,sans-serif;margin:0;padding:16px;background:#fafafa;color:#111}
.row{display:flex;gap:8px;align-items:center;margin-bottom:12px;flex-wrap:wrap}
select,input,button{font:inherit;padding:6px 10px;border-radius:8px;border:1px solid #ccc;background:#fff}
button{background:#111;color:#fff;border-color:#111;cursor:pointer}
canvas{max-width:100%;border-radius:12px;background:#eee}
</style></head><body>
<div class="row"><input type="file" id="f" accept="image/*">
<select id="page"><option>@wldd.memes</option><option>@desi.chaos</option><option>@office.lols</option></select>
<select id="corner"><option value="br">Bottom right</option><option value="bl">Bottom left</option><option value="tr">Top right</option></select>
<button id="dl">Download</button></div>
<canvas id="c" width="600" height="400"></canvas>
<script>
const c=document.getElementById('c'),x=c.getContext('2d');let img=null;
function draw(){x.fillStyle='#eee';x.fillRect(0,0,c.width,c.height);
if(img){c.width=img.width;c.height=img.height;x.drawImage(img,0,0)}else{x.fillStyle='#999';x.font='20px system-ui';x.fillText('Drop an image to start',20,40)}
const t=document.getElementById('page').value,k=document.getElementById('corner').value,s=Math.max(16,c.width/28);
x.font='bold '+s+'px system-ui';const w=x.measureText(t).width,p=s*0.8;
const X=k.includes('r')?c.width-w-p:p,Y=k.includes('b')?c.height-p:p+s;
x.fillStyle='rgba(0,0,0,.45)';x.fillText(t,X+2,Y+2);x.fillStyle='#fff';x.fillText(t,X,Y)}
document.getElementById('f').onchange=e=>{const r=new FileReader();r.onload=()=>{img=new Image();img.onload=draw;img.src=r.result};r.readAsDataURL(e.target.files[0])};
document.getElementById('page').onchange=draw;document.getElementById('corner').onchange=draw;
document.getElementById('dl').onclick=()=>{const a=document.createElement('a');a.download='stamped.png';a.href=c.toDataURL();a.click()};
draw();
</script></body></html>$html$,
 null, null, null, null, array['Design','Content'], 'Editors were stamping watermarks by hand in Canva.',
 '11111111-1111-4111-8111-000000000004', now() - interval '20 days', now() - interval '20 days', now() - interval '4 days'),

-- 4. Embeddable: hashtag mixer
('22222222-2222-4222-8222-000000000004', 'hashtag-mixer', 'Hashtag Mixer',
 'Shuffles our approved hashtag sets so every post isn''t a copy-paste.',
 E'Pick a niche, get a fresh mix of 12 hashtags from the approved pool: 4 broad, 4 mid, 4 niche.',
 'embeddable', 'Distribution', array['hashtags','instagram'], 'live',
 null, null, null, null, null, null, null,
 $html$<!doctype html><html><head><meta charset="utf-8"><style>
body{font-family:system-ui,sans-serif;margin:0;padding:16px;background:#fafafa}
select,button{font:inherit;padding:6px 10px;border-radius:8px;border:1px solid #ccc}
button{background:#111;color:#fff;border-color:#111;cursor:pointer}
#out{margin-top:12px;padding:12px;background:#fff;border-radius:12px;border:1px solid #e5e5e5;line-height:1.8;min-height:60px}
</style></head><body>
<select id="n"><option value="memes">Memes</option><option value="office">Office humour</option><option value="cricket">Cricket</option></select>
<button id="go">Mix</button> <button id="cp">Copy</button>
<div id="out">Hit Mix.</div>
<script>
const P={memes:['memes','memesdaily','indianmemes','desimemes','funny','relatable','memer','dankmemes','bollywoodmemes','memepage','lol','comedy','hinglish','trending'],
office:['officehumor','corporatelife','worklife','mondaymood','9to5','wfh','officememes','bosslife','meetings','startuplife','hustle','salaryday'],
cricket:['cricket','cricketmemes','ipl','teamindia','cricketlovers','sixer','cricketfans','worldcup','cricketlife','umpire','bcci','stadium']};
const out=document.getElementById('out');
document.getElementById('go').onclick=()=>{const a=[...P[document.getElementById('n').value]].sort(()=>Math.random()-.5).slice(0,12);out.textContent=a.map(t=>'#'+t).join(' ')};
document.getElementById('cp').onclick=()=>navigator.clipboard&&navigator.clipboard.writeText(out.textContent);
</script></body></html>$html$,
 null, null, null, null, array['Social','Distribution'], 'Same 30 hashtags on every post was hurting reach.',
 '11111111-1111-4111-8111-000000000002', now() - interval '5 days', now() - interval '5 days', now() - interval '5 days'),

-- 5. Hosted: cross-post scheduler
('22222222-2222-4222-8222-000000000005', 'crosspost', 'Crosspost',
 'Schedule one reel to IG, YouTube Shorts and Moj in a single go.',
 E'Upload once, set captions per platform, pick a time. Handles aspect-ratio checks and retries failed uploads.',
 'hosted', 'Distribution', array['scheduling','reels','shorts'], 'live',
 'https://crosspost.example.com', 'https://github.com/wldd-example/crosspost',
 E'# Crosspost\n\nNext.js + a queue worker. See `/docs` for deploy notes.',
 now() - interval '10 days', 6, now() - interval '9 days', 'https://www.loom.com/share/example-crosspost',
 null, null, null, null,
 'Sign in with your WLDD Google account. Ask Diya to connect your page to the Meta business account.',
 array['Social','Distribution','Content'], 'Posting the same video three times by hand.',
 '11111111-1111-4111-8111-000000000002', now() - interval '60 days', now() - interval '9 days', now() - interval '1 day'),

-- 6. Hosted: brand deal tracker
('22222222-2222-4222-8222-000000000006', 'deal-desk', 'Deal Desk',
 'Every brand deal, its deliverables, and whether we got paid.',
 E'Kanban for brand deals: pitched → signed → delivered → invoiced → paid. Pulls deliverable links straight from the posting calendar.',
 'hosted', 'Sales', array['brands','crm','invoices'], 'live',
 'https://dealdesk.example.com', null, null, null, null, null, null,
 null, null, null, null,
 'Partnerships team has edit access; everyone else is read-only. Ask Rohan.',
 array['Partnerships','Finance'], 'Deals were scattered across five spreadsheets.',
 '11111111-1111-4111-8111-000000000005', now() - interval '35 days', now() - interval '12 days', now() - interval '6 days'),

-- 7. Hosted, building: channel health dashboard
('22222222-2222-4222-8222-000000000007', 'channel-pulse', 'Channel Pulse',
 'One screen with reach, saves and follower velocity for all 60+ pages.',
 E'Early build. Currently pulls Instagram insights for 22 pages; YouTube coming next.',
 'hosted', 'Analytics', array['dashboard','instagram','youtube'], 'building',
 'https://pulse.example.com', null, null, null, null, null, null,
 null, null, null, null, 'Read-only Meta business token is held by the server; you only need a WLDD login.',
 array['Data','Leadership','Content'], 'Nobody could compare pages without exporting CSVs.',
 '11111111-1111-4111-8111-000000000006', now() - interval '6 days', now() - interval '1 day', now() - interval '1 day'),

-- 8. Code, building: meme template finder
('22222222-2222-4222-8222-000000000008', 'template-finder', 'Template Finder',
 'Describe a meme ("guy looking back at other girl") and get the blank template.',
 E'CLIP embeddings over our 4,000-template archive. Search by description or by uploading a used meme.',
 'code', 'Content', array['search','embeddings','templates'], 'building',
 null, 'https://github.com/wldd-example/template-finder',
 E'# Template Finder\n\nSemantic search over the template archive.\n\n```bash\nuv sync\nuv run python index.py ./templates\nuv run python serve.py\n```',
 now() - interval '1 day', 3, now() - interval '1 day', null,
 null, null, null,
 E'1. Clone the repo\n2. `uv sync`\n3. Download the archive from the shared drive into `./templates`\n4. `uv run python index.py ./templates`',
 'Shared drive access to the template archive.',
 array['Content','Design'], 'Editors lose 10 minutes per post hunting for a blank template.',
 '11111111-1111-4111-8111-000000000003', now() - interval '2 days', now() - interval '1 day', now() - interval '1 day'),

-- 9. AI workflow: n8n invoice chaser
('22222222-2222-4222-8222-000000000009', 'invoice-chaser', 'Invoice Chaser',
 'n8n flow that nudges brands about unpaid invoices at 7, 14 and 30 days.',
 E'Reads Deal Desk for invoiced-but-unpaid deals and sends a polite (then less polite) email from finance@.',
 'ai_workflow', 'Ops', array['n8n','email','finance'], 'live',
 null, null, null, null, null, null, null,
 null,
 '{"name":"Invoice Chaser","nodes":[{"name":"Every morning","type":"n8n-nodes-base.scheduleTrigger"},{"name":"Unpaid deals","type":"n8n-nodes-base.httpRequest"},{"name":"Pick template","type":"n8n-nodes-base.switch"},{"name":"Send email","type":"n8n-nodes-base.gmail"}]}',
 'n8n',
 E'1. In n8n, **Import from file** and paste the JSON.\n2. Set the Deal Desk and Gmail credentials (Ops has them).\n3. Activate.',
 'Needs the finance@ Gmail credential and a Deal Desk API token, both held by Ops in n8n.',
 array['Finance','Ops','Partnerships'], 'Chasing 40 invoices by hand every month.',
 '11111111-1111-4111-8111-000000000007', now() - interval '25 days', now() - interval '25 days', now() - interval '8 days'),

-- 10. AI workflow, idea: thumbnail grader
('22222222-2222-4222-8222-000000000010', 'thumbnail-grader', 'Thumbnail Grader',
 'Prompt chain that scores a Shorts thumbnail and says what to fix.',
 E'Idea stage. Plan: vision model grades contrast, face size, text legibility at phone size, then suggests one fix.',
 'ai_workflow', 'AI', array['thumbnails','youtube','vision'], 'idea',
 null, null, null, null, null, null, null,
 null,
 E'Step 1: Describe the thumbnail in one sentence.\nStep 2: Score 1–10 on contrast, focal point, text legibility at 200px.\nStep 3: Name the single change that would raise the lowest score.',
 'prompt_chain', null, null, array['Design','Content'], 'Thumbnail reviews depend on whoever is around.',
 '11111111-1111-4111-8111-000000000004', now() - interval '1 day', now() - interval '1 day', now() - interval '1 day');

-- Co-builders
insert into public.tool_builders (tool_id, profile_id) values
  ('22222222-2222-4222-8222-000000000005', '11111111-1111-4111-8111-000000000003'),
  ('22222222-2222-4222-8222-000000000007', '11111111-1111-4111-8111-000000000003'),
  ('22222222-2222-4222-8222-000000000001', '11111111-1111-4111-8111-000000000001'),
  ('22222222-2222-4222-8222-000000000009', '11111111-1111-4111-8111-000000000005');

-- ---------- engagement ----------
-- Deterministic spread: each person upvotes/uses a different subset.
insert into public.upvotes (tool_id, user_id, created_at)
select t.id, p.id, now() - (random() * interval '20 days')
from public.tools t cross join public.profiles p
where t.status <> 'idea'
  and (abs(hashtext(t.id::text || p.id::text)) % 10) < 6;

insert into public.uses (tool_id, user_id, created_at)
select t.id, p.id, now() - (random() * interval '20 days')
from public.tools t cross join public.profiles p
where t.status = 'live'
  and (abs(hashtext(p.id::text || t.slug)) % 10) < (case t.slug when 'crosspost' then 9 when 'watermark-stamper' then 8 when 'caption-roaster' then 7 else 4 end);

insert into public.events (tool_id, type, user_id, created_at)
select t.id, (array['view','view','view','open','run'])[1 + (g % 5)], p.id, now() - (g * interval '37 minutes')
from public.tools t cross join public.profiles p cross join generate_series(1, 6) g
where (abs(hashtext(t.slug || p.id::text || g)) % 3) = 0;

insert into public.comments (tool_id, author_id, body, created_at) values
  ('22222222-2222-4222-8222-000000000005', '11111111-1111-4111-8111-000000000001', 'This saved my Sunday. Can we get Snapchat Spotlight too?', now() - interval '4 days'),
  ('22222222-2222-4222-8222-000000000005', '11111111-1111-4111-8111-000000000002', 'Spotlight is on the list, their API is… a journey.', now() - interval '4 days' + interval '2 hours'),
  ('22222222-2222-4222-8222-000000000003', '11111111-1111-4111-8111-000000000008', 'Could it remember my last page choice?', now() - interval '3 days'),
  ('22222222-2222-4222-8222-000000000001', '11111111-1111-4111-8111-000000000006', 'Variant 5 is genuinely unhinged. 10/10.', now() - interval '1 day'),
  ('22222222-2222-4222-8222-000000000002', '11111111-1111-4111-8111-000000000001', 'Caught the "chammak challo remix" trend a full day early, thanks!', now() - interval '6 days'),
  ('22222222-2222-4222-8222-000000000008', '11111111-1111-4111-8111-000000000004', 'Happy to tag the first 500 templates if it helps.', now() - interval '1 day');

-- ---------- requests ----------
insert into public.requests (id, title, description, requested_by, claimed_by, claimed_at, status, linked_tool_id, created_at) values
  ('33333333-3333-4333-8333-000000000001', 'Auto-subtitles in Hinglish',
   'Something that burns accurate Hinglish subtitles into reels. Current tools butcher the Hindi bits.',
   '11111111-1111-4111-8111-000000000001', null, null, 'open', null, now() - interval '2 days'),
  ('33333333-3333-4333-8333-000000000002', 'Who posted what, where?',
   'A log of every post across all pages so we stop double-posting the same meme.',
   '11111111-1111-4111-8111-000000000004', '11111111-1111-4111-8111-000000000003', now() - interval '1 day', 'claimed', null, now() - interval '9 days'),
  ('33333333-3333-4333-8333-000000000003', 'Cross-post to Shorts and Moj in one go',
   'Uploading three times is killing us.',
   '11111111-1111-4111-8111-000000000001', '11111111-1111-4111-8111-000000000002', now() - interval '58 days', 'done',
   '22222222-2222-4222-8222-000000000005', now() - interval '70 days'),
  ('33333333-3333-4333-8333-000000000004', 'Brand-safe checker for captions',
   'Flag captions that could get a brand partner upset before they go out.',
   '11111111-1111-4111-8111-000000000005', null, null, 'open', null, now() - interval '5 days');

insert into public.request_votes (request_id, user_id)
select r.id, p.id from public.requests r cross join public.profiles p
where (abs(hashtext(r.id::text || p.id::text)) % 10) < 5;

-- One flag so the admin page has something to show.
insert into public.flags (tool_id, reporter_id, reason, created_at) values
  ('22222222-2222-4222-8222-000000000007', '11111111-1111-4111-8111-000000000005',
   'Link 404s for me, is this still up?', now() - interval '12 hours');

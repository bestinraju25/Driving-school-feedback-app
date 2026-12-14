const crypto = require('node:crypto');
const { createClient } = require('@supabase/supabase-js');

const supabase = () => {
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SECRET_KEY;
  if (!url || !key) throw new Error('Supabase server environment variables are not configured.');
  return createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
};
const json = (res, status, data, headers = {}) => { res.status(status).setHeader('Cache-Control','no-store'); for (const [k,v] of Object.entries(headers)) res.setHeader(k,v); return res.json(data); };
const parseBody = req => req.body && typeof req.body === 'object' ? req.body : {};
const cookie = req => (req.headers.cookie || '').split(';').map(x=>x.trim()).find(x=>x.startsWith('alfa_admin='))?.slice('alfa_admin='.length) || '';
const sign = value => crypto.createHmac('sha256', process.env.SESSION_SECRET || '').update(value).digest('hex');
const issueSession = () => { const payload = Buffer.from(JSON.stringify({ exp: Date.now()+8*60*60*1000, nonce: crypto.randomBytes(16).toString('hex') })).toString('base64url'); return `${payload}.${sign(payload)}`; };
const validSession = req => { try { const [p,s] = cookie(req).split('.'); if (!p || !s || !process.env.SESSION_SECRET) return false; const a=Buffer.from(s,'hex'), b=Buffer.from(sign(p),'hex'); if(a.length!==b.length || !crypto.timingSafeEqual(a,b)) return false; return JSON.parse(Buffer.from(p,'base64url').toString()).exp > Date.now(); } catch { return false; } };
const cookieHeader = (v, maxAge=28800) => `alfa_admin=${v}; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=${maxAge}`;
const hashPassword = (password, salt) => crypto.scryptSync(password, salt, 64).toString('hex');
const safeInstructor = x => ({id:x.id,name:x.name,category:x.category,role:x.role,photo:x.photo_url||'',active:x.active,order:x.sort_order});

module.exports = async (req,res) => {
  try {
    const db=supabase();
    const p='/'+(Array.isArray(req.query.path)?req.query.path.join('/'):String(req.query.path||''));
    const method=req.method;
    if(method==='GET' && p==='/public-config') {
      const [{data:settings,error:e1},{data:staff,error:e2}] = await Promise.all([
        db.from('app_settings').select('school_name,location').eq('id',1).single(),
        db.from('instructors').select('*').eq('active',true).order('sort_order')
      ]);
      if(e1) throw e1; if(e2) throw e2;
      return json(res,200,{school:{schoolName:settings.school_name,location:settings.location},instructors:(staff||[]).map(safeInstructor)});
    }
    if(method==='POST' && p==='/reviews') {
      const b=parseBody(req), reviews=Array.isArray(b.instructorReviews)?b.instructorReviews:[], office=b.officeReview||null;
      if(!reviews.length&&!office) return json(res,400,{error:'Add an instructor or office review first.'});
      if(String(b.studentName||'').length>80) return json(res,400,{error:'Student name is too long.'});
      const ids=[...new Set(reviews.map(x=>x.instructorId))];
      if(ids.length){const {data:staff,error}=await db.from('instructors').select('id').in('id',ids).eq('active',true);if(error)throw error;if((staff||[]).length!==ids.length)return json(res,400,{error:'One or more instructors are unavailable.'});}
      for(const x of reviews){if(x.rating!==null && x.rating!==undefined && (!Number.isInteger(x.rating)||x.rating<1||x.rating>10))return json(res,400,{error:'Rating must be 1–10.'});if(String(x.comment||'').length>1000)return json(res,400,{error:'A comment is too long.'});}
      if(office && office.rating!==null && office.rating!==undefined && (!Number.isInteger(office.rating)||office.rating<1||office.rating>10))return json(res,400,{error:'Office rating must be 1–10.'});
      const id='ALFA-'+Date.now().toString(36).toUpperCase()+'-'+crypto.randomBytes(3).toString('hex').toUpperCase();
      const {data:submission,error:se}=await db.from('feedback_submissions').insert({id,student_name:String(b.studentName||'').trim().slice(0,80)}).select('id,submitted_at').single(); if(se)throw se;
      if(reviews.length){const {error}=await db.from('instructor_reviews').insert(reviews.map(x=>({submission_id:id,instructor_id:x.instructorId,rating:x.rating??null,comment:String(x.comment||'').slice(0,1000)})));if(error)throw error;}
      if(office){const {error}=await db.from('office_reviews').insert({submission_id:id,rating:office.rating??null,tags:Array.isArray(office.tags)?office.tags.slice(0,12):[],comment:String(office.comment||'').slice(0,1000)});if(error)throw error;}
      return json(res,201,{ok:true,id:submission.id});
    }
    if(method==='POST' && p==='/admin/login') {
      const b=parseBody(req), username=String(b.username||''), password=String(b.password||'');
      let {data:admin,error}=await db.from('admin_users').select('*').eq('username',username).maybeSingle(); if(error)throw error;
      if(!admin){const {count,error:ce}=await db.from('admin_users').select('id',{count:'exact',head:true});if(ce)throw ce;
        const initialUser=process.env.ADMIN_USERNAME||'admin', initialPass=process.env.ADMIN_INITIAL_PASSWORD||'2026';
        if((count||0)!==0 || username!==initialUser || password!==initialPass)return json(res,401,{error:'Incorrect username or password'});
        const salt=crypto.randomBytes(16).toString('hex'); const {data:created,error:ie}=await db.from('admin_users').insert({username,salt,password_hash:hashPassword(password,salt)}).select('*').single();if(ie)throw ie;admin=created;
      }
      const candidate=Buffer.from(hashPassword(password,admin.salt),'hex'), expected=Buffer.from(admin.password_hash,'hex');
      if(candidate.length!==expected.length||!crypto.timingSafeEqual(candidate,expected))return json(res,401,{error:'Incorrect username or password'});
      return json(res,200,{ok:true},{'Set-Cookie':cookieHeader(issueSession())});
    }
    if(method==='POST' && p==='/admin/logout') return json(res,200,{ok:true},{'Set-Cookie':cookieHeader('',0)});
    if(p.startsWith('/admin/')) {
      if(!validSession(req))return json(res,401,{error:'Please log in again.'});
      if(method==='GET' && p==='/admin/data'){
        const [{data:settings,error:e1},{data:staff,error:e2},{data:subs,error:e3}]=await Promise.all([
          db.from('app_settings').select('*').eq('id',1).single(),
          db.from('instructors').select('*').order('sort_order'),
          db.from('feedback_submissions').select('id,student_name,submitted_at,instructor_reviews(id,instructor_id,rating,comment),office_reviews(rating,tags,comment)').order('submitted_at',{ascending:false})
        ]); if(e1)throw e1;if(e2)throw e2;if(e3)throw e3;
        return json(res,200,{settings:{schoolName:settings.school_name,location:settings.location},instructors:(staff||[]).map(safeInstructor),reviews:(subs||[]).map(x=>({id:x.id,studentName:x.student_name,submittedAt:x.submitted_at,instructorReviews:(x.instructor_reviews||[]).map(y=>({instructorId:y.instructor_id,rating:y.rating,comment:y.comment})),officeReview:x.office_reviews?.[0]||null}))});
      }
      if(method==='POST' && p==='/admin/instructors'){
        const b=parseBody(req);if(!String(b.name||'').trim())return json(res,400,{error:'Name required'});
        let photo_url='';if(b.photo)photo_url=await uploadPhoto(db,b.photo);
        const {data,error}=await db.from('instructors').insert({name:String(b.name).trim().slice(0,100),category:b.category==='2W'?'2W':'4W',role:String(b.role||'Instructor').slice(0,100),photo_url,active:true}).select('*').single();if(error)throw error;return json(res,201,safeInstructor(data));
      }
      const im=p.match(/^\/admin\/instructors\/([^/]+)$/);
      if(im){const id=decodeURIComponent(im[1]);if(method==='PUT'){const b=parseBody(req),u={};for(const k of ['name','role'])if(b[k]!==undefined)u[k]=String(b[k]).slice(0,100);if(b.category!==undefined)u.category=b.category==='2W'?'2W':'4W';if(b.active!==undefined)u.active=!!b.active;if(b.photo!==undefined)u.photo_url=b.photo?await uploadPhoto(db,b.photo):null;const {data,error}=await db.from('instructors').update(u).eq('id',id).select('*').single();if(error)throw error;return json(res,200,safeInstructor(data));}if(method==='DELETE'){const {error}=await db.from('instructors').update({active:false}).eq('id',id);if(error)throw error;return json(res,200,{ok:true});}}
      const rm=p.match(/^\/admin\/reviews\/([^/]+)$/);if(method==='DELETE'&&rm){const {error}=await db.from('feedback_submissions').delete().eq('id',decodeURIComponent(rm[1]));if(error)throw error;return json(res,200,{ok:true});}
      if(method==='POST'&&p==='/admin/settings'){const b=parseBody(req);const {error}=await db.from('app_settings').update({school_name:String(b.schoolName||'ALFA DRIVING SCHOOL').slice(0,120),location:String(b.location||'').slice(0,120)}).eq('id',1);if(error)throw error;return json(res,200,{ok:true});}
      if(method==='POST'&&p==='/admin/password'){const b=parseBody(req),{data:admins,error}=await db.from('admin_users').select('*').limit(1);if(error)throw error;const a=admins?.[0];if(!a)return json(res,400,{error:'Admin account not found'});const old=Buffer.from(hashPassword(String(b.currentPassword||''),a.salt),'hex'),expected=Buffer.from(a.password_hash,'hex');if(old.length!==expected.length||!crypto.timingSafeEqual(old,expected))return json(res,400,{error:'Current password incorrect'});if(String(b.newPassword||'').length<8)return json(res,400,{error:'Use at least 8 characters'});const salt=crypto.randomBytes(16).toString('hex');const {error:ue}=await db.from('admin_users').update({salt,password_hash:hashPassword(b.newPassword,salt)}).eq('id',a.id);if(ue)throw ue;return json(res,200,{ok:true},{'Set-Cookie':cookieHeader('',0)});}
    }
    return json(res,404,{error:'Not found'});
  } catch(e) { console.error('API error:',e); return json(res,500,{error:e.message||'Server error'}); }
};

async function uploadPhoto(db,dataUrl){
  const m=String(dataUrl).match(/^data:(image\/(?:png|jpeg|webp));base64,([A-Za-z0-9+/=]+)$/);if(!m)throw new Error('Photo must be PNG, JPEG or WebP.');
  const buffer=Buffer.from(m[2],'base64');if(buffer.length>2*1024*1024)throw new Error('Photo too large (max 2 MB).');
  const ext=m[1]==='image/jpeg'?'jpg':m[1].split('/')[1],name=`instructors/${crypto.randomUUID()}.${ext}`;
  const {error}=await db.storage.from('alfa-instructor-photos').upload(name,buffer,{contentType:m[1],upsert:false});if(error)throw error;
  const {data}=db.storage.from('alfa-instructor-photos').getPublicUrl(name);return data.publicUrl;
}

// Opens Razorpay's own payment window. Card and bank details never touch this site.
async function payOnline(o){
 if(!window.Razorpay)await new Promise((ok,no)=>{const s=document.createElement('script');s.src='https://checkout.razorpay.com/v1/checkout.js';s.onload=ok;s.onerror=()=>{s.remove();no(Error('The payment window could not open. Check your internet and try again.'))};document.head.append(s)});
 return new Promise((ok,no)=>{const w=new Razorpay({key:o.rzp.key,order_id:o.rzp.order,amount:o.total*100,currency:'INR',name:'Rayloom Nest',description:'Order RN'+o.no,prefill:{name:o.name,contact:'+91'+o.rzp.phone},theme:{color:'#39422d'},
  handler:async r=>{for(let i=0;i<3;i++)try{const x=await fetch(`/api/orders/${o.token}/paid`,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({payment:r.razorpay_payment_id,signature:r.razorpay_signature})});if(x.ok)break}catch{}ok()},
  modal:{ondismiss:()=>no(Error('Payment was not completed. Press the button to try again.'))}});w.open()})}

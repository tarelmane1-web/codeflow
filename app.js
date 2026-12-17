var firebaseConfig = {
apiKey: "AIzaSyCc_qGx_bbY9wUt1e-5Jb4jzIiRuot0zUw",
authDomain: "codeflow-20549.firebaseapp.com",
projectId: "codeflow-20549",
storageBucket: "codeflow-20549.firebasestorage.app",
messagingSenderId: "1068563187087",
appId: "1:1068563187087:web:7fdea48cf7f02cbc4af7fa"
};
firebase.initializeApp(firebaseConfig);
var auth = firebase.auth();
var db = firebase.firestore();
var user = null;
var curProj = null;

document.getElementById('loginBtn').onclick = function(){
var p = new firebase.auth.GoogleAuthProvider();
auth.signInWithRedirect(p).catch(function(e){alert('خطأ: '+e.message)});
};
document.getElementById('logoutBtn').onclick = function(){auth.signOut()};
document.getElementById('copyIdBtn').onclick = function(){
if(!user){alert('سجّل دخول أولاً');return;}
navigator.clipboard.writeText(user.uid).then(function(){
alert('✅ تم نسخ معرّفك! أرسله لصديقك عبر واتساب.');
}).catch(function(){prompt('انسخ معرّفك يدوياً:', user.uid);});
};

auth.getRedirectResult().then(function(result){
  if(result.credential){
    console.log("Login success via redirect");
  }
}).catch(function(e){alert("خطأ: "+e.message)});
auth.onAuthStateChanged(function(u){
user = u;
if(u){
document.getElementById('login').classList.add('hidden');
document.getElementById('app').classList.remove('hidden');
document.getElementById('uname').textContent = 'مرحباً '+u.displayName;
loadProjects();
} else {
document.getElementById('login').classList.remove('hidden');
document.getElementById('app').classList.add('hidden');
}
});

function loadProjects(){
db.collection('projects').where('members','array-contains',user.uid).onSnapshot(function(snap){
var shared=[], priv=[];
snap.forEach(function(doc){
var d = doc.data(); d.id = doc.id;
if((d.members||[]).length>1) shared.push(d); else priv.push(d);
});
renderCards('sharedList', shared, 'shared');
renderCards('privateList', priv, 'private');
});
}

function renderCards(cid, arr, type){
var c = document.getElementById(cid); c.innerHTML='';
if(arr.length===0){c.innerHTML='<div class="empty">لا توجد مشاريع</div>';return;}
arr.forEach(function(p){
var sd=0, st=(p.sharedTasks||[]).length;
(p.sharedTasks||[]).forEach(function(t){if(t.done)sd++});
var pct = st>0?Math.round(sd/st*100):0;
var mem=(p.members||[]).length;
var card=document.createElement('div');
card.className='card '+type;
card.innerHTML='<h3>'+p.name+'</h3><p>'+(p.description||'بدون وصف')+'</p>'+
'<p class="members">👥 '+mem+' عضو</p>'+
'<div class="prog-bar"><div class="prog-fill" style="width:'+pct+'%"></div></div>'+
'<p class="task-count">🤝 '+sd+'/'+st+' ('+pct+'%)</p>'+
'<div class="actions"><button class="btn-task" onclick="openTasks(\''+p.id+'\')">المهام</button>'+
(p.createdBy===user.uid?'<button class="btn-add" onclick="addMember(\''+p.id+'\')">➕ عضو</button><button class="btn-del" onclick="delProj(\''+p.id+'\')">حذف</button>':'')+
'</div>';
c.appendChild(card);
});
}

window.addMember=function(id){
var uid=prompt('الصق معرّف صديقك (الـ UID):');
if(!uid||!uid.trim()){return;}
uid=uid.trim();
if(uid.length<20){alert('❌ المعرّف قصير — انسخه كاملاً من زر "📇 معرّفي"');return;}
db.collection('projects').doc(id).update({
members:firebase.firestore.FieldValue.arrayUnion(uid)
}).then(function(){
alert('✅ تمت الإضافة! صديقك سيرى المشروع في "🤝 المشاريع المشتركة".');
}).catch(function(e){alert('خطأ: '+e.message);});
};

document.getElementById('addBtn').onclick=function(){
var name=document.getElementById('pName').value.trim();
var desc=document.getElementById('pDesc').value.trim();
var notes=document.getElementById('pNotes').value.trim();
if(!name){alert('ادخل اسم المشروع');return;}
var eid=document.getElementById('editId').value;
if(eid){
db.collection('projects').doc(eid).update({name:name,description:desc,notes:notes}).then(function(){alert('تم التعديل');clearForm();});
} else {
db.collection('projects').add({name:name,description:desc,notes:notes,createdBy:user.uid,members:[user.uid],sharedTasks:[],privateTasks:{},createdAt:new Date().toLocaleDateString('ar-EG')}).then(clearForm);
}
};
document.getElementById('cancelBtn').onclick=clearForm;
function clearForm(){
document.getElementById('pName').value='';
document.getElementById('pDesc').value='';
document.getElementById('pNotes').value='';
document.getElementById('editId').value='';
document.getElementById('addBtn').textContent='إضافة';
document.getElementById('cancelBtn').classList.add('hidden');
}

window.openTasks=function(id){
curProj=id;
db.collection('projects').doc(id).get().then(function(doc){
var d=doc.data();
document.getElementById('mTitle').textContent=d.name;
renderShared(d.sharedTasks||[]);
renderPrivate((d.privateTasks||{})[user.uid]||[]);
document.getElementById('taskModal').classList.remove('hidden');
});
};
document.getElementById('closeModal').onclick=function(){document.getElementById('taskModal').classList.add('hidden');curProj=null;};

document.getElementById('addShared').onclick=function(){
var t=document.getElementById('sInput').value.trim(); if(!t)return;
db.collection('projects').doc(curProj).update({sharedTasks:firebase.firestore.FieldValue.arrayUnion({id:Date.now(),text:t,done:false,by:user.uid})});
document.getElementById('sInput').value='';
};
function renderShared(arr){
var l=document.getElementById('sList'); l.innerHTML='';
arr.forEach(function(t){
var li=document.createElement('li'); li.className='t-item'+(t.done?' done':'');
li.innerHTML='<input type="checkbox" class="t-check" '+(t.done?'checked':'')+' onchange="toggleS('+t.id+')"><span class="t-text">'+t.text+'</span>';
l.appendChild(li);
});
var d=0; arr.forEach(function(t){if(t.done)d++});
var pct=arr.length>0?Math.round(d/arr.length*100):0;
document.getElementById('sPct').textContent=pct+'%';
document.getElementById('sFill').style.width=pct+'%';
}
window.toggleS=function(tid){
db.collection('projects').doc(curProj).get().then(function(doc){
var arr=doc.data().sharedTasks;
arr.forEach(function(t){if(t.id===tid)t.done=!t.done});
db.collection('projects').doc(curProj).update({sharedTasks:arr});
});
};

document.getElementById('addPrivate').onclick=function(){
var t=document.getElementById('pInput').value.trim(); if(!t)return;
var u={}; u['privateTasks.'+user.uid]=firebase.firestore.FieldValue.arrayUnion({id:Date.now(),text:t,done:false});
db.collection('projects').doc(curProj).update(u);
document.getElementById('pInput').value='';
};
function renderPrivate(arr){
var l=document.getElementById('pList'); l.innerHTML='';
arr.forEach(function(t){
var li=document.createElement('li'); li.className='t-item'+(t.done?' done':'');
li.innerHTML='<input type="checkbox" class="t-check" '+(t.done?'checked':'')+' onchange="toggleP('+t.id+')"><span class="t-text">'+t.text+'</span><button class="t-del" onclick="delP('+t.id+')">x</button>';
l.appendChild(li);
});
var d=0; arr.forEach(function(t){if(t.done)d++});
var pct=arr.length>0?Math.round(d/arr.length*100):0;
document.getElementById('pPct').textContent=pct+'%';
document.getElementById('pFill').style.width=pct+'%';
}
window.toggleP=function(tid){
db.collection('projects').doc(curProj).get().then(function(doc){
var arr=(doc.data().privateTasks||{})[user.uid]||[];
arr.forEach(function(t){if(t.id===tid)t.done=!t.done});
var u={}; u['privateTasks.'+user.uid]=arr;
db.collection('projects').doc(curProj).update(u);
});
};
window.delP=function(tid){
db.collection('projects').doc(curProj).get().then(function(doc){
var arr=((doc.data().privateTasks||{})[user.uid]||[]).filter(function(t){return t.id!==tid});
var u={}; u['privateTasks.'+user.uid]=arr;
db.collection('projects').doc(curProj).update(u);
});
};

window.delProj=function(id){
if(confirm('حذف المشروع؟')) db.collection('projects').doc(id).delete();
};

document.getElementById('exportBtn').onclick=function(){
db.collection('projects').where('members','array-contains',user.uid).get().then(function(snap){
var arr=[]; snap.forEach(function(d){arr.push({id:d.id,data:d.data()})});
var blob=new Blob([JSON.stringify({app:'CodeFlow',author:'Med Moctar El Mane',projects:arr},null,2)],{type:'application/json'});
var a=document.createElement('a'); a.href=URL.createObjectURL(blob); a.download='codeflow.json'; a.click();
});
};

-- m(n): 32 onaltılık kod
create or replace function m(n int) returns text language sql immutable as $$ select md5('kur'||n) $$;
-- 1-5 bilgili deneme (bitiyor/bitti/lisanslı...), 10-14 eski bilgisiz
insert into lisans.installations(machine,version,office_name,contact,phone,email,note,first_seen,last_seen,trial_id,trial_started_at,trial_expires_at) values
 (m(1),'2.5.3','Uydurma Ofis Bir','Ayşe Örnek','0500 000 00 01','','',now()-interval '20 days',now()-interval '1 day','DEN1',now()-interval '20 days',now()+interval '3 days'),
 (m(2),'2.5.3','','','','','',now()-interval '20 days',now()-interval '1 day','DEN2',now()-interval '20 days',now()+interval '2 days'),
 (m(3),'2.5.3','','','','','',now()-interval '40 days',now()-interval '9 day','DEN3',now()-interval '40 days',now()-interval '10 days'),
 (m(4),'2.5.3','Uydurma Ofis Dört','Ali Örnek','0500 000 00 04','dort@ornek.test','',now()-interval '40 days',now()-interval '9 day','DEN4',now()-interval '40 days',now()-interval '12 days'),
 (m(5),'2.5.3','','','','','',now()-interval '1 days',now(),'DEN5',now()-interval '1 days',now()+interval '29 days'),
 (m(10),'2.4.0','','','','','',now()-interval '120 days',now()-interval '90 days','DEN10',now()-interval '120 days',now()-interval '90 days'),
 (m(11),'2.4.0','','','','','',now()-interval '120 days',now()-interval '1 days','DEN11',now()-interval '120 days',now()-interval '80 days'),
 (m(12),'2.4.0','','','','','aranacak',now()-interval '120 days',now()-interval '80 days','DEN12',now()-interval '120 days',now()-interval '80 days'),
 (m(13),'2.4.0','Eski Ofis Adlı','','','','',now()-interval '120 days',now()-interval '80 days','DEN13',now()-interval '120 days',now()-interval '80 days'),
 (m(14),'2.4.0','','','','','Kişisel bilgiler silindi (KVKK) · 01.10.2026',now()-interval '120 days',now()-interval '80 days','DEN14',now()-interval '120 days',now()-interval '80 days'),
 (m(20),'2.5.3','Lisanslı <b>Ofis</b> & Ortakları','Can Örnek','','','',now()-interval '200 days',now()-interval '1 hour',null,null,null),
 (m(21),'2.5.3','Lisanslı Ofis Eski Bilgisayar','','','','',now()-interval '200 days',now()-interval '1 hour',null,null,null),
 (m(22),'2.5.3','','','','','',now()-interval '200 days',now()-interval '40 days','DEN22',now()-interval '200 days',now()-interval '170 days');
insert into lisans.licenses(id,key,customer,contact,phone,expires_at,machine,activated_at,created_at) values
 ('LIS-A','DO-AAAAA-AAAAA-AAAAA-AAAAA','Lisanslı Ofis','Can Örnek','',now()+interval '20 days',m(20),now()-interval '80 days',now()-interval '100 days'),
 ('LIS-B','DO-BBBBB-BBBBB-BBBBB-BBBBB','Boşta Lisans','','',null,null,null,now()-interval '5 days');
insert into lisans.license_bindings(license_id,machine,bound_at,released_at) values('LIS-A',m(21),now()-interval '100 days',now()-interval '80 days'),('LIS-A',m(20),now()-interval '80 days',null);
insert into lisans.events(at,type,actor,machine,license_id,ip,detail)
 select now()-interval '79 days'+(g||' days')::interval,'license.stop_sent','servis',m(21),'LIS-A','127.0.0.2','{}' from generate_series(0,78) g;
insert into lisans.events(at,type,actor,machine,license_id,detail) values
 (now()-interval '100 days','license.created','operator',null,'LIS-A','{"customer":"Lisanslı Ofis"}'),
 (now()-interval '80 days','license.released','operator',m(21),'LIS-A','{}'),
 (now()-interval '5 days','license.created','operator',null,'LIS-B','{}'),
 (now()-interval '20 days','trial.started','servis',m(1),'DEN1','{"contact":"Ayşe Örnek","phone":"0500 000 00 01"}'),
 (now()-interval '20 days','trial.started','servis',m(2),'DEN2','{}'),
 (now()-interval '40 days','trial.started','servis',m(3),'DEN3','{}'),
 (now()-interval '40 days','trial.started','servis',m(4),'DEN4','{}'),
 (now()-interval '1 days','trial.started','servis',m(5),'DEN5','{}'),
 (now()-interval '3 days','license.not_found','servis',m(5),null,'{"keyEnd":"<img>"}'),
 (now()-interval '2 days','license.not_found','servis',m(5),null,'{"keyEnd":"ZZZZZ"}');

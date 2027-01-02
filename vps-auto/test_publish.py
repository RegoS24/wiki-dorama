import json,tempfile,unittest,hashlib
from pathlib import Path
from publish import *
def make(rev,items):
 out={}; rawmap={}
 for p,data in items.items():
  src='ru/index.html' if p=='index.html' else p; rawmap[BASE+rev+'/'+src]=data; b=render(data,rev) if p=='index.html' else data
  out[p]={'source':src,'sha256':digest(b),'source_sha256':digest(data),'size':len(data)}
 return validate({'version':1,'release':rev,'files':out}),rawmap
HTML=b'<html><head><base href="../public/"><meta name="local-edition" content="1"><title>A</title></head><body>clubComposeTeaser notificationInboxBody data-notice-read data-notice-delete</body></html>'
class Test(unittest.TestCase):
 def setUp(self):
  self.t=tempfile.TemporaryDirectory();self.root=Path(self.t.name)/'site';self.state=Path(self.t.name)/'state';self.root.mkdir();self.state.mkdir()
  self.old,_=make('a'*40,{'index.html':HTML,'public/app.js':b'old','poster-worker.js':b'worker'});self.new,self.data=make('b'*40,{'index.html':HTML,'public/app.js':b'new','poster-worker.js':b'worker','public/assets/new.webp':b'fixture image'});
  for p,b in {'index.html':render(HTML,'a'*40),'public/app.js':b'old','poster-worker.js':b'worker','user-data.sqlite':b'not touched','public/assets/local.webp':b'local image'}.items(): atomic(self.root/p,b)
  atomic(self.state/'manifest.json',json.dumps(self.old).encode())
 def tearDown(self): self.t.cleanup()
 def download(self,url,limit): return self.data[url]
 def test_apply_and_noop(self):
  self.assertTrue(apply(self.root,self.state,self.old,self.new,self.download));self.assertEqual((self.root/'public/app.js').read_bytes(),b'new');self.assertEqual((self.root/'user-data.sqlite').read_bytes(),b'not touched');self.assertEqual((self.root/'public/assets/local.webp').read_bytes(),b'local image');self.assertFalse(apply(self.root,self.state,self.new,self.new,self.download));self.assertIn('b'*40,(self.root/'index.html').read_text())
 def test_bad_hash(self):
  self.data[BASE+'b'*40+'/public/app.js']=b'bad';self.assertRaises(ValueError,apply,self.root,self.state,self.old,self.new,self.download);self.assertEqual((self.root/'public/app.js').read_bytes(),b'old');self.assertIn('a'*40,(self.root/'index.html').read_text())
 def test_local_edit(self):
  atomic(self.root/'public/app.js',b'local');self.assertRaises(ValueError,apply,self.root,self.state,self.old,self.new,self.download);self.assertEqual((self.root/'public/app.js').read_bytes(),b'local')
 def test_rollback(self):
  def writer(p,b):
   if p.name=='index.html': raise OSError('fixture fails')
   atomic(p,b)
  self.assertRaises(OSError,apply,self.root,self.state,self.old,self.new,self.download,writer);self.assertEqual((self.root/'public/app.js').read_bytes(),b'old');self.assertFalse((self.root/'public/assets/new.webp').exists());self.assertEqual(json.loads((self.state/'manifest.json').read_text()),self.old)
 def test_path_escape(self):
  for p in ['../user-data.sqlite','public/../foo.js','public/studio.js','public/foo.mp3','public/assets/../../bad.js','backend/index.js','/etc/passwd']:
   self.assertFalse(valid_path(p),p)
  (self.root/'public/assets/new.webp').symlink_to(self.root/'user-data.sqlite');self.assertRaises(ValueError,apply,self.root,self.state,self.old,self.new,self.download)
 def test_same_revision_rejects_modified_manifest(self):
  altered=json.loads(json.dumps(self.old));altered['files']['public/app.js']['size']=1;self.assertRaises(ValueError,apply,self.root,self.state,self.old,altered,self.download)
if __name__=='__main__': unittest.main(verbosity=2)

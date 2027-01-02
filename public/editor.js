'use strict';
const staticCatalog=!!document.querySelector('meta[name="catalog-mode"]')||location.hostname.endsWith('.github.io');
const localEdition=!!document.querySelector('meta[name="local-edition"]');
const fileEdition=!!document.querySelector('meta[name="file-edition"]');
const personalMode=()=>localEdition||(!ownerSite&&!online&&catalogChecked);
const copyData=value=>typeof structuredClone==='function'?structuredClone(value):JSON.parse(JSON.stringify(value));
let editor=false, draft=false;
function escapeText(v){return String(v).replace(/[&<>"']/g,x=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[x]))}

const esc=escapeText,service=(location.hostname==='wikidorama.online'||/^(?:prod|stage)-app54996619(?:-[a-z0-9-]+)?[.]pages(?:-ac)?[.]vk-apps[.](?:com|ru)$/.test(location.hostname))?'https://wikidorama.online':'https://wiki-dorama-cinema.buddingpanel17.chatgpt.site';
const ownerSite=location.hostname==='wiki-dorama-snow.buddingpanel17.chatgpt.site';
const mediaURL=name=>service+'/media/'+name;
// Real, source-checked thumbnails served from this application's own origin.
const localPosterIds=new Set([164,167,170,176,181,183,194,203,224,226,227,239,240,256,262,263,274,318,338,364,369,375,377,427,436,439,458,461,463,483,484,522,543,549,573,646,649,655,660,704,705,711,730,731,747,753,760,770,782,783,788,807,811,813,828,836,853,858,863,864,899,900,934,939,941,972,976,997,1020,1043,1044,1065,1078,1103,1104,1120,1138,1151,1167,1200,1203,1204,1214,1255,1259,1265,1274,1342,1363,1379,1538]);
const pinnedPoster=id=>Boolean(movie(id)?.sourceKey)||id>=1&&id<=160||localPosterIds.has(id)||id===191||id===636||id>=1885&&id<=1894?'assets/posters/'+id+'.webp':'';
const storedArt=id=>{const path=pinnedPoster(id),rev=id===7?'e707a7d4a381':privatePosterCredits[id]?.localized?privatePosterCredits[id].rev:'';return path&&/^[a-f0-9]{12}$/.test(rev||'')?path+'?v='+rev:path};
// Catalogue-only responsive copies: detail and hero artwork continue to use art(d).
const cardThumbs={"/media/018694a64f4293051b01a0f2d475ddf6c634be96e77651d41590d61ed5a18d62.webp":["d31c265219fcb45c1766300de50b20e740f2cf953fefc44d15441113e833d36e-480.webp","018694a64f42"],"/media/038b000468bd72e3cb3dc87d65a28c049d6add7def3c393fb91a07bd85831584.webp":["2cf8cd74784933c83e18279457afaa9dc8d2391d64695b5c230d905fe925f50c-480.webp","038b000468bd"],"/media/04d00d0271338843bf30158da7f5c61e6931e97ff6462008f074bb83d46d6d53.webp":["a021bf653f88b8fd113bfb5249219f34817c0857b3540c5535091068964418cf-480.webp","04d00d027133"],"/media/052b0974460e6662c41df26ae069e003e8aa27813e93a8c9079f2a4b8d0a0c4b.webp":["a1504669efc576ddcb31ac529b2df4f39fff44b5bdf530b753b901283cc1d38f-480.webp","052b0974460e"],"/media/08c8288230e57aec8a12a7b89ac8586f573a378f972165ccee3e62ea474ebbe3.webp":["cb51ba09cf9e1bddeddca324fd37dbe2a24b2803d8cc2596ea9ae5dba616e61a-480.webp","08c8288230e5"],"/media/0e9219c9f3d751844e3faec4c7286998ffc88df36e4ac452c26ee087173737c3.webp":["dd725cc24fdad8ccf35ea59c6207e7889cb867e25b04caffcef86d2da26efc6a-480.webp","0e9219c9f3d7"],"/media/0f89f58268b3774db7fdec4e8f7c8eda20c0301fd005d5ef62d67713166c4d44.webp":["9fb18da021695b7c863b491b8d71ead5e1df234894771330ca9c96e7d95e6105-480.webp","0f89f58268b3"],"/media/0fc1eab32ef63c75f86393389c02a2c05ba954b59598fe9d9b4d2dbfa07d728d.webp":["cc3b46e983727ed65b5aa03c1638417ed663b75c8b527030fc9ac864371e14e3-480.webp","0fc1eab32ef6"],"/media/194c66f1ecf44d82d1c0ce97ccb4bbf58f61c694608635e854345c673e302560.webp":["e57c683624c6045b5d4db163f8d8e417b858a01f5329b9dd8c50a27b49e1d804-480.webp","194c66f1ecf4"],"/media/19d297fdc58e7c045f4dd26fa6765bdf3c6033d2ad5be0b76c730d097964ee86.webp":["b3f08c9ba11ed6452c35157f88f85b39e3fc815b7877810b9386680402a02057-480.webp","19d297fdc58e"],"/media/1dc082fc4c5ce4b1bc50db16b8d815ff59958c9e32d730de5410c9066d0ab4fb.webp":["979baf22d7b115f2cdea39bdae768d106fa3a07a707e3e14a0c71604a05a1f08-480.webp","1dc082fc4c5c"],"/media/217641463701bad884fbf2d66450af0ecee1aa0e969fdef295e778eec991e86d.webp":["49815eb8de10035f052797703180751e91588b17be686f226cf99d985c0514c2-480.webp","217641463701"],"/media/246c8c8ebfa32cc58c5577163b33a254ef2f291fb57169a221927410d19aec5b.webp":["806163a0a34a4e26bcd74667e72b3144f68dda539b3aebaf1475409850aa94d2-480.webp","246c8c8ebfa3"],"/media/25ca45e01d43703438b9313c960c16bb0cf156bb9bcd4d50bcbdf2c71140e0a9.webp":["c2b6adc21674ee8430bb1decad47b5adc43ca05d203e52ce28456cde96538617-480.webp","25ca45e01d43"],"/media/2a862e2a8da22cea94e29aabacc5ccbc162512df06b21c9a91a76251ca3af58b.webp":["da37dde204bdd8760621f5b63aa75aefe5cd1a2ad1f373933c2c2fd86a43cabd-480.webp","2a862e2a8da2"],"/media/3075d2b891b47218e988f13cbdd704764c7b77e1280f833a745a83900822ef26.webp":["208ec2723b7bab0f9d1531e7498a06de51b9c1f6585f27fa24179d5763c6dac1-480.webp","3075d2b891b4"],"/media/3910c5733a571b2f444c3068aef860b4748623d05789a64d67d013b32da374be.webp":["b2d4b35bd434f04a3899f2e2eafa515e6b4d45d38a3f0190675d11d96270a04c-480.webp","3910c5733a57"],"/media/417421816b4059187828430610e93a039386c53dfe7686b693df96b37f8522da.webp":["1020491908ac653e56707a72a6956c562f825496e94b9efb88a14a754349f7db-480.webp","417421816b40"],"/media/4c57793fd1b777fa4e4c98434e23cc0ec3408ae08869cbe9f2dffefa0ce88cc5.webp":["d31fdacb144b763407f18c6dfdea3de0e543a2700863aac139ecd107d0ddc42e-480.webp","4c57793fd1b7"],"/media/4c9dc87cac57309756540add9757038341984b1309c3d17e619397ce4f045faf.webp":["423e68836c56fe53b9fd18c1c01a14320b78157ac6e88f1b3c9cc7b8ea05a1cb-480.webp","4c9dc87cac57"],"/media/52d6764f18b2a0b17ebc552a64cd3f350587d691e49df6d3247534d3d20a01a1.webp":["2d43cc604381edcce99244e97fcead9148817068ed4726dfb0588bf8074e0bd1-480.webp","52d6764f18b2"],"/media/680218eb8ec17081e3b480989dceb02689d38a26271f724c58915c8385c09f36.webp":["f14e5c66b380afed5c7b9838f3a50aa9929d6c3165622e37076ee867838b749b-480.webp","680218eb8ec1"],"/media/7792ba786ee1c5a26bd20cdbb447f6cb056c0f7a47ce7273c19d7d9e2dfac804.webp":["7b177f152b69cf36e3053711c6c19a9e7e2af51d7454042b14ff434cf6691fca-480.webp","7792ba786ee1"],"/media/780c7bfd28edbb4f26e8e31d025653b7b87760c2e9e4e6e54a17214af918b906.webp":["eaef484179f99b06e464c1ca0bd55ac9a5bff59fb82154e8c71ef6e14d386869-480.webp","780c7bfd28ed"],"/media/786d405031c11b10f305c84444084a4be5e4f1665a80381670a155a49b054770.webp":["17310cc8e9038bc10e59cd1c92dceb6ee4816b4b746ec0e174dfd8035bb321d3-480.webp","786d405031c1"],"/media/79502d46d3c14e4843d87468acf3a258dac40c46ff389619cdd0d9e48aa9b7fb.webp":["8c77f962eeaccd9bc145447bec8705a1439cce19db4e80874320b8b4f153da83-480.webp","79502d46d3c1"],"/media/7d562a6c546acb590c2603df36f54fa12079fe70812aa7592462026fe226156f.webp":["b10aec2ff2b7ca2634e6335286b13fa75e45b24ff5b3bf3283cb3c671104c54d-480.webp","7d562a6c546a"],"/media/906f6694e1b2cd77b523f074c9df979b74719dffc19aa41f077508401866c2e8.webp":["f42c462e2c413ea4cc006c98e981f951ab4b6a1e88a5cd46a11674ad79827b5e-480.webp","906f6694e1b2"],"/media/93a898e4c31332e4ab13901e72fc4916fbd472519af2af31c7b070a5f5288b2b.webp":["9e8be8b057cfb8b1371ce1ae54439090a62c22a355728f002a2521230e03bfdc-480.webp","93a898e4c313"],"/media/97377fe02c5115824cfd79cdcc579a0602a73e230bafedeaf6786d84f2082f77.webp":["02275e69e8273f86202415b6e4ed2bbc743c2059e02f4349acd04f2eead5a9b8-480.webp","97377fe02c51"],"/media/a471ccf1b9e3f2d0bf4c18e8d70552c56bef4d4aa956c82ddc4cbfc116e85e6e.webp":["a78754fa0aed7b60175edf0ec4b88a7b2aeffed6004cd0c1e94dac9da4046df0-480.webp","a471ccf1b9e3"],"/media/aa73a8cbf19865a7dfc9e0fc9356b317dfc185f0b2da7cdafe599b3bd703516b.webp":["abc33d33fbdbe1325b8fffa04608801475349f4bbff98685fcc1fe9adc7e889a-480.webp","aa73a8cbf198"],"/media/aa9f6092fe53e446c7b1441115fc5139dd25d7743bf04242a774eb2937c3e6b3.webp":["cac9de9b10affda2b3b1d9a89c98d30456fa57826d9c72ad5f1614857f94f84c-480.webp","aa9f6092fe53"],"/media/b3bbd5cbc2367a242a80e01c2c1ca43e524e208cc9514c8b67ed64ccebbd1eba.webp":["b6b27e011c2093adb84aef35b6cfea1a316b01d2bdbd41574f2cfcc152eac3e2-480.webp","b3bbd5cbc236"],"/media/b6da41a30b7ec352e03fd49d890c7f7315ff6407fbf90505aa89a8e7c61d8e13.webp":["897ee81302c200fc1f49363a607f51a09360595572c1c04fa3a0f9f19bb0f4e7-480.webp","b6da41a30b7e"],"/media/ba685be3fd187f616f1c91a16f3fde1839107e0d1d7ac98ca7f07c1d1df6973e.webp":["fdf6daa5caef17ff8e143050fb24d0dd394fb03e21eb5784d46881c153adaca0-480.webp","ba685be3fd18"],"/media/c42f3980afef381347e33e97bdd3e515b2f341dd482e605f53da6861eca57f25.webp":["f381b396cda58702b8afd47fc775fb91bbd44738e033ab3355f98190e96e84c8-480.webp","c42f3980afef"],"/media/c857bb6c4766dad946c71cff0c059cc27fd2f03cbdca132fd1b08a1ad074eca9.webp":["80f2af59800116d783f243bfae8605e6b47497c32a44cbec55bb7f23bec1e08e-480.webp","c857bb6c4766"],"/media/c8a6077651acb92f77f1895b72aa4d7929a7375de1a15f87f948e54e9d748c6d.webp":["5bca8cca833a475b8b900217aff52a222fa8de0090d0be3973ce8e6807f659a5-480.webp","c8a6077651ac"],"/media/d2dcc3985bb149a5c00426147799099ef73d8830c89b1dd2fcdda11cde4ff8cf.webp":["ded022b7b8843e8f57bc7e6e4902f472dee3d9ef954c8be0123df2f38f2b3248-480.webp","d2dcc3985bb1"],"/media/d66e694f7d1ef2294c7ef60cecc92805d35ca5261f795e79765b3ae7f540cbf2.webp":["faaf6915e1d515d510420a89fabb14bcb0a025a5c8566a7d34a81770b9e0b561-480.webp","d66e694f7d1e"],"/media/db78d0b9fe9324d0a51ad4d371d8c95c84f0b204d3c74a2d7d8e00f4d6ab42d1.webp":["d03aca72e1d3f1d70cdc0b998cc19b4dfee59c03ba49a15c2926bf8cbe24731c-480.webp","db78d0b9fe93"],"/media/e51a336eaa2baff9274f1c1ffb6c37c837f029bec8ddda114455d93bc1170eae.webp":["c25487347aaa611008695a77c6a306eb34303458673b30d3c6bb5d00b46917a5-480.webp","e51a336eaa2b"],"/media/efc06537e3dc1a68c504bbc540b1bdc6fa866069c423d72dd6b9b19c1f18e29c.webp":["d3ed00492bacc0b4c666b621c1dc05c1364e2035e74e575ed8493ba7b9c97b04-480.webp","efc06537e3dc"],"/media/f2e18ab746cae0cfd0a5470b7522975ccdb55a59ba4076dd73d0dc794be71e98.webp":["11f07b929dc6f15f6c1bbd229442fdd153e87c443f1000e42b87ab22919090da-480.webp","f2e18ab746ca"],"/media/f9841d855739328a8993ff0adb27430585b5e068678ab624a9d85c33d3f9db8f.webp":["6194a68cf4c236582cc12828ccd3024c55fa727992cc33022732f3f2c2881466-480.webp","f9841d855739"],"/media/fbc062552e5c918747681e5e8113893973805ed63dfa8764bf3dbe5fdf483240.webp":["b543658fd12cc7d10b5ba3f24783244926ff79eadf04f060bbeff84533612426-480.webp","fbc062552e5c"],"/media/fc0182209906130ec711ca812f8a1ef7d5a78a234d08a15f10613354db3be31c.webp":["e850e71ac0fbf5f7096c974240693aea9b9d991d3fb0e7466225e7e6c22ed353-480.webp","fc0182209906"],"/media/fc8b4992b95c74e0031a217633c1010c89c9fc4486ac629dd1481bdf1e5d98fc.webp":["e589e5d08ba7c5a1b72141082b3e30199fb94f9c96cca4f9b9a740cec899ac82-480.webp","fc8b4992b95c"],"/media/fdf084709b9a5fef5861bde9e45e4bf3f12bafae02ec9ab9660fee68f4169518.webp":["450c15eb21a863397d08641345533fd5851da419f7abf0dc4683f115689dc36e-480.webp","fdf084709b9a"],"/media/ff3acce77cc04aeb6847a856f7acebebcb140eb0a27676a3c4c00aee19dc15b2.webp":["14d8a71ce7713aaa043dc3cf31d8030cd2c419d800ce974919a6b5af3f23f72f-480.webp","ff3acce77cc0"],"assets/actor-eugenieliu-expansion.webp":["ae56a007465101d73d1bd4fd1bec8c635c551cc59a2c40904508eae1f929ef79-480.webp","eafba1bc3127"],"assets/actor-hanchaeah-expansion.webp":["5193f54d37776235fad554faa5e81e53a7239d28cc82d3cc2de15939217da7f8-480.webp","712b4d6d4130"],"assets/actor-kimsihoo-expansion.webp":["e0050175469cf2554a6818ea4c380071ee36a44c6c157e8d7c230fc42df93d01-480.webp","cc3db3a5be56"],"assets/actor-kingonewang-expansion.webp":["c2af632fd08208cd0af03c7f370bb53549663b7e0eb684be7f9c7cf4a0c0c3c3-480.webp","15930aab32f8"],"assets/actor-marcuschang-expansion.webp":["f17b476a5a51969d65baecc8748bf537c169a279d63971b0011deb4212d38693-480.webp","98a19d29d90b"],"assets/actor-meganlai-expansion.webp":["210b1d91e22ea211410ca4da7c0e9a368b6d752d49eb148c970d1433491b2724-480.webp","00a284b8f159"],"assets/actor-minitsai-expansion.webp":["1bb00ec046a57a610b6d43c36b8a1560a21789f7f8f253b082b92cfc057eba2a-480.webp","f3f46ed71a5c"],"assets/actor-showluo-expansion.webp":["186247cc3e6eb9b34002871c84e8d4c74df5f7612e268f463e3b834a8fd7f642-480.webp","8e453adb04a6"],"assets/actor-viviansung-expansion.webp":["8a3bcac4b7b2318efe45e0ad2a4bcbe53fafe6d9953ee4ab7391168cc40217eb-480.webp","981a19ba51fa"],"assets/actor-wukangren-expansion.webp":["3365974f5b7eb64879fb317b28f593be48cd87918412cf35451dcdfa7ebe2703-480.webp","3745be1a6999"],"assets/posters/1888.webp":["2a7a0928fd28f9c6f6e25deee5dd36724c27ef720eb286e5fe0d50be7eeed589-480.webp","f7671fdefed8"],"assets/posters/1954.webp":["1b04852b56d348798d150c8f171402468d106328670bf68ba6a7d80c77359305-480.webp","927d82d1c3ef"],"assets/posters/1989.webp":["04d3ebc3d7e554f2866f3b8259b6e506dccf2d8b7095adbdea2c26d1ffdafebd-480.webp","e563677aae04"],"assets/posters/1990.webp":["fbe15ad0ebad80589c82390f51e0096179b9e61e0be39f2667e6cfa6dbf8f8b3-480.webp","697b6bbe8cf8"],"assets/posters/1991.webp":["5c07adb4b1d2d3371444f7d2433aecc11ceab9baaf237f8cf1f19ce607d9942e-480.webp","d4ee7dbfb10b"],"assets/posters/1992.webp":["49e8970ec7d20e28caedf71a9fe8d1ade7a0822e006c05d478a2d80bd0d27cb6-480.webp","195096da6ee8"],"assets/posters/1993.webp":["1849584acf89e98cc3baaaf6f1a6d13665c3ae97eef9ea7fb7f6c88fca61b68b-480.webp","e4c6e27cd48e"],"assets/posters/1994.webp":["35d98f5844bbe5adef64ce05f2d0163008f6339c9d442771eb486dd32f8a7374-480.webp","1fd8f5de67f3"],"assets/posters/1995.webp":["405b093524be120673ece24f02eccee702c115d841ffd3effd446588e23b817a-480.webp","72d0683fb692"],"assets/posters/1996.webp":["dd534e312e28a1ebf98d1b679fe3fe3d2880c0a1d975c481937d971e115a20b8-480.webp","7afa7f9b3020"],"assets/posters/1997.webp":["17b84c74fa1438a1519466a50fdd8cb1e153e56f4740ddd1049bee075de0a44a-480.webp","5498e16a7eca"],"assets/posters/1998.webp":["a7cc8b172932f52e6d7df99a4f5189e0b4305b0b9c6885ef8b098a94755ed4c0-480.webp","a74cd84cbe12"],"assets/posters/1999.webp":["6617608987ac7c9c5493f167844c575d9fb382bcc3990a4e43a06fc69c01fae0-480.webp","a31e990195e3"],"assets/posters/2000.webp":["b6b4f5c339bc27ca7b0018307874e4251aef5b9bb5d6fe19168009eac1ad7d7c-480.webp","27f3a8212b3f"],"assets/posters/2001.webp":["7c0205d25cecd1b5a8d5b7e25e916c5da8df1fffde156348027f31e3c52ccbd0-480.webp","c714df7960c8"],"assets/posters/2002.webp":["f3e9cbdf0ba8e1ea3b979ca7388d80103c7c4fa3fd0049e6daae501f9eb0bd37-480.webp","f2452cf07622"],"assets/posters/2003.webp":["8d85aa577680b90f203ed401ed15ae9541b4cd7a0ffde4f48ff2b292c47ef93a-480.webp","93e46358d604"],"assets/posters/2004.webp":["c159150dd60e6927d6f013e4d865e31c7c228b1b334832af4f7f5c41d9e72772-480.webp","1f1906783837"],"assets/posters/2005.webp":["207b93b51401a25de0eafb69002387053ce868c92adfc801a576fe6459e71124-480.webp","19f08edfe159"],"assets/posters/2006.webp":["d8a837cd55eb7d4c2145de60a95c297e8205408fe3fa60466829afc2ec44b4c7-480.webp","3ea63ea3ecd1"],"assets/posters/2008.webp":["26ae2bc686ae13f15f52f6589fcd4e64432e1b452409a503738ee7505eaf7699-480.webp","cff3a7047afa"],"assets/posters/2009.webp":["3d6850871a8098b0b78ac2b578dbfe365fac4079f975c484133910624ba82d23-480.webp","c21492436025"],"assets/posters/2010.webp":["90281e9ea789e18e9eb2ed628f430a62853093d043b1430e86eac2b018dd6a13-480.webp","756ac8ceafa0"],"assets/posters/2011.webp":["729d810e953b97f42ed60b5a7b582d9245bb2de36e2a82ab222f3885f116620d-480.webp","d045eb98e215"],"assets/posters/2012.webp":["971f04aca8d2fea9fdf58b669c07ceaa2db85c816ecdf69b9735ce4394fee8dc-480.webp","f0e135406bdb"],"assets/posters/2013.webp":["7d9a6412df93654bd56c452a7a289b66ff317882e3a33ee2ae8dd7ee644930f8-480.webp","63cc7035ce41"],"assets/posters/2014.webp":["21855b181d292b616e898ad9fc01a31d4d186ae5ad16908311bbf2c45db1d113-480.webp","a9b7256d23f9"],"assets/posters/2015.webp":["e6d725db8c44f00fa6af9ac50db8b0e3b4331d95fd49fc7a320e5ee77cadd57b-480.webp","949bdd061ad5"],"assets/posters/2016.webp":["e75898e976d6aae68f1f1a1b85b945e29834546ac6b2739353fdd15ca7e5868d-480.webp","35025ff0fbcf"],"assets/posters/2017.webp":["4bce4cf4808e1bd89232e1017e250eeeb66cb9869729daf6d62103b501eced60-480.webp","cbbe57b0f67e"],"assets/posters/2018.webp":["c13fe0e04705c69f1d0ba62e09e67c485bda65c830c6a73407c1c86cf5f09e8d-480.webp","4dbff4be8d16"],"assets/posters/2019.webp":["f7ecf498cdbecc23f3279120d618284fc96f7ce34b94a4890ac8ea0536a6fc5e-480.webp","9ec767564f80"],"assets/posters/2020.webp":["b582ea1d74bb912ac5cebd95e764385a87b40870ab1e0d57e431f1a97166bff8-480.webp","b860a768e2fd"],"assets/posters/2021.webp":["811de3f09fe387b2a87a24bc6393028951b9d39c74eb7241b96f74fc9a822d4a-480.webp","b8c956398d1b"],"assets/posters/2022.webp":["aa328deed31bff070ba05bf6f4d91688af6891c0114ce9ddabb8eedf38df3736-480.webp","09159eff2344"],"assets/posters/2023.webp":["205f9091ce79e12f87b58ccc1891ecfc64f5ad1b31bcc9bd1644fa9351b8af2a-480.webp","bd997ad7270c"],"assets/posters/2024.webp":["d242c45f4518ac5fa0d1f118bfd13b9b2a517da8563433f2b8ad3b4cdd1e0e1c-480.webp","8d5bc8a035fe"],"assets/posters/2025.webp":["37a2640661e688ea413f779c189fdcdc924f52f48f645a30a0b6d853f6106300-480.webp","e1af3933f607"],"assets/posters/2026.webp":["36936a07e1e5ed61253195e48623b4be7c43e70a32e1f79278112d44bd12380b-480.webp","d76ae8fae7cd"],"assets/posters/2027.webp":["38a24ae164782d34a40d7b23813d0d79ee3fe358bb243630380ae63cfc716147-480.webp","1049f2058cd7"],"assets/posters/2028.webp":["6fe2e2bc4abdc8d3975cfacef473b73ea9a31491e795f6d4bc104e22892498f5-480.webp","e3a62544f1a7"],"assets/posters/2029.webp":["87ef728b96e1479816a5826487a0568bc76c9863b636cda1585c9d89f7d24d38-480.webp","9bcf7474864c"],"assets/posters/2030.webp":["0659e03fc6d758d65158ed0e58e070d28436721205eaaf70a9c19ba8efb060a9-480.webp","1b7a23cf22c1"],"assets/posters/2032.webp":["b96c8677b91cbc73c6976878dc6f7ae8d6339594165ed34d085c7d6d20ac57b7-480.webp","19c54504a24c"],"assets/posters/2034.webp":["cf5cbbac913d5e07d298a1c6e7ef3a8bfa531d7e57daa69de28704b074da3ce9-480.webp","5402567ccd17"],"assets/posters/2040.webp":["e499c2a9f23c5c6a6efb3f860d05cf740e48d94a7c3b0903a0bbb04cc4d810d6-480.webp","345b82fb52b3"],"assets/posters/2041.webp":["6678ad655e20410c9089d4d28f8193ac38542d5111196eafeaba0a78206d7813-480.webp","8336f26b2a54"],"assets/posters/2043.webp":["a6b01b83e73e55779dc2f22ae5059e47b1ad6d3d58d9faba5c681f1de9b5569d-480.webp","a1b366165933"],"assets/posters/2045.webp":["2f6c1b59aed342e45c553033a84d410b32e841b9d998e1036809e8c15f86f96c-480.webp","d993c26a0aab"],"assets/posters/2046.webp":["e0a74ae02e0d90523f66a966eac7cc01bc1f665806a2e5651e1c9d2f69308ffa-480.webp","ac8d77ac31dc"],"assets/posters/2047.webp":["f08039d0d3fab90071841c99cd7af45a048adb0a164e62b576c3be6a965ce8e8-480.webp","fc3c8f68cbff"],"assets/posters/2048.webp":["ac6b0a0b76e452580b945395fec33c51609a0e06993c5428ec1539a0cb6962bf-480.webp","6212c4d34770"],"assets/posters/2050.webp":["05b98e241216fc960ba9cf15595e593cd5e21ea45b2c8234339572c88f80239f-480.webp","a5afbaa77839"],"assets/posters/2054.webp":["c0594defe8517749a29ee46cef74b69b758a1902aa8c899a5a1c481d7c97c655-480.webp","324ab2d72500"],"assets/posters/2055.webp":["f897df90d39ad83eac3bd0492e5e2b4a74631ed728193b07a2a0f8f2f37310b6-480.webp","3385b1575a89"],"assets/posters/2061.webp":["abbe99b2cb14d49c08bfbb7e948284a9b1fd4cb6d9800a982384a9441b2af625-480.webp","e853c54eccc7"],"assets/posters/2064.webp":["6f8f47c71e88eada639588d6660dcb37f62615ea45505174398a112464142bde-480.webp","40166a065166"],"assets/posters/2065.webp":["18b3908c5e991291c7fdddd1fa5d977ba04ff2141948a5f0b6e8f98bedcb0e3b-480.webp","02bf345e761a"],"assets/posters/2066.webp":["471151267406ce8edaadced63266703a0d3fa7c1942e09f6a0f36d182cefc973-480.webp","55ea3d1a6516"],"assets/posters/2067.webp":["fb01c90bdf391695c256dba11276e54c32ff7d9aea8344ab43af7ca49c737776-480.webp","e294bb830dba"],"assets/posters/2068.webp":["f3f6e51f06b63261da3d0fea9e81e83fe28a0d9437053e3eb9e128c3079d405e-480.webp","c614a9ae50c5"],"assets/posters/2071.webp":["193055fe12683137ee9da172070abbeb04cb34760a591eba7880a972cdce059d-480.webp","33d061ef5d2e"],"assets/posters/2072.webp":["272642ac088cca9f54da391e7fdd84e4f28a970fa205c985b7e6c0b947edd31b-480.webp","5cf7f797cf61"],"assets/posters/2073.webp":["2f6f2115262659af1c82a268a80cc08707d1a639550afd0cefc8d8785cc16b9e-480.webp","9c1c64d73c4c"],"assets/posters/2074.webp":["838768d0d11fea3fdd5188d26c28d7b0dee4cbae4a68bf09faf7857e8849e2e7-480.webp","38042d3ff6b7"],"assets/posters/2075.webp":["500aeb028201cd39af5d77e2a8f4f38d08aab3efe5a5c3b72fe0f0dd6fb97a47-480.webp","7124363c6f22"],"assets/posters/2076.webp":["7da2ac9e0bc0c5af63ec76c839d70d234b94b9dfd93c04485c98c5cd1c982499-480.webp","6a20f1e58eb5"],"assets/posters/2077.webp":["8e7eb4a8c965c3f6134dcc20c43b9ec1f61082e9b9469d0dc5d153a23f67462a-480.webp","e5eb29fc2aee"],"assets/posters/2078.webp":["46f426c7a3dd022731d954aa5a69f7dec4f13ae1dc7f78f8467a035b84926114-480.webp","d92ac448a532"],"assets/posters/2079.webp":["b23645663fe826ab215cf96230af198d8c887cd9fd16f66e469840dcbf86abfe-480.webp","e3e44a1c4122"],"assets/posters/2081.webp":["2919620b6f06b03540ade7253ad9aeb8d9157d9c724784bc57ebb4ba4fa667e9-480.webp","813d31d71567"],"assets/posters/2083.webp":["4ff6ca912d7bb9848dbbff9ae85c53c28ee9e6561554aca5885b3c6938c2e545-480.webp","8bc47e1d03d4"],"assets/posters/2087.webp":["5f7063dfcca10fc97fdae8d8bf239248734fd2496729a5e27d306c7292b17673-480.webp","30f059b0d7d0"],"assets/posters/2088.webp":["6507858b168261ef7fffa3a76b41d0f76af00294ce6afeb8154571fcf0130a17-480.webp","5158c351c04c"],"assets/posters/2089.webp":["45e780d7eb657a2268ad62c35fd6cf0c858ed0064a9d4090b0a746117e4b6702-480.webp","2ec02a773bb1"],"assets/posters/2091.webp":["0e947fd64d0c22724356278dc44b2b933aed2de1f4c7e2b90acfb33aa919c300-480.webp","c204370ff705"],"assets/posters/2092.webp":["8c8d9622923dff7b2a9fda3373ea10301cc581afa405fe23444ee731ef95b313-480.webp","c08a4a0e5bad"],"assets/posters/2093.webp":["e0f35c3dedc2b1241468f7cc55bc45ca2b08638a85a464683a711f9b967f981d-480.webp","0637eb594e98"],"assets/posters/2094.webp":["adc87c6714ecd1bbfe622b1a12214737d3f8f1dc658a3b9427e5348527216c4e-480.webp","c0a3455d54dd"],"assets/posters/2098.webp":["91447725fe504b16d3df9f2dd379f239f1e98206cc13dea51533087c040fa806-480.webp","c3065e7b76a1"],"assets/posters/2100.webp":["c12209ed6230a58f43fac781e129bf8a97311e88c42a7f31edde1dcec2404244-480.webp","9e00a31a1130"],"assets/posters/2101.webp":["3211baa97f681887e1a0bb7b68b383f8ed1cc99d16cd44447e6e459477499254-480.webp","a4d1eeb2b317"],"assets/posters/2102.webp":["5d07aec286a19ba0eeef3336d51deff19e33cfe1a4e8542eb4cd8478a7378924-480.webp","b19c50fc5e16"],"assets/posters/2103.webp":["343fe4d0546de0b887b11e65b7ea8c3ee7f7f02b91bbaf67c3aa13a187718482-480.webp","1ac87a9e326d"],"assets/posters/2105.webp":["1bf0b025beffbca2967e25fd6c421002688ff84d22385ca807edb8ba93c9013b-480.webp","880ad5331a65"],"assets/posters/2106.webp":["d69496afffaf728faf19683d8fe2663a6137d7cf6a17cb382292af8197fabd08-480.webp","fb170057d905"],"assets/posters/2107.webp":["43444273a526a642533e1439ffce06d268f3dfe7910111bfbf48a3733ef70ac8-480.webp","49a443759e5a"],"assets/posters/2108.webp":["97ede42af1a1ba036f6ff8924ad647ed799192be69ea9416da4c99075146dcef-480.webp","ee9d5c1963a0"],"assets/posters/2109.webp":["727f8dd53f90023b7fd879d77d8eadaa3d889d6a0365780b5f9aa7e3d9b4100f-480.webp","54d65a25384a"],"assets/posters/2111.webp":["9e0460c15970dd272ce533a7644ee6faa68cfc0442bde735b4f07fbb3c35fd37-480.webp","6846e450e3a2"],"assets/posters/2112.webp":["b6d526da6e43816598b24afcedf05b61623025404ddd22466d40f8c2f9ce08bf-480.webp","f36c8325a4d7"],"assets/posters/2113.webp":["9aa2d75767ef9fd026500048f6c85f0f065261e84d5570e8070cd764bf8548f5-480.webp","b2a46e016a5d"],"assets/posters/2114.webp":["46ba931623cebcd258c74802880a113ff0fa65dc62d2a704da5687dd3825f51e-480.webp","94a7763287da"],"assets/posters/2115.webp":["df0a117b269b824b67cb28dbe7dfef3695634d7926be688662ac556b38e3aca6-480.webp","f008e61c69de"],"assets/posters/2117.webp":["2d9e61e0665c214f137107c7e161e224f0b0db11a369a99319e65bcea8033367-480.webp","2558388a1798"],"assets/posters/2118.webp":["bbd51202bc6978a306acc773787f13e4d20cdfedbef7abb01424a2e187fe2b88-480.webp","bf823d641f69"],"assets/posters/2121.webp":["a7854ea50a724b5469c9f0dd70b0ef69081c189a6e58368da28aa4aa85262d7b-480.webp","ed55c05b0ac9"],"assets/posters/2122.webp":["6507497fa43db2dde679c3737161d86021f992068ababbbf92b109aea735bdea-480.webp","fbae52780e1a"],"assets/posters/2123.webp":["621544cdac66ec52e8ef8e23805d569429b0cdaca2f3d727a3b6b78ff16cc739-480.webp","b57c6d40a669"],"assets/posters/2124.webp":["4487b8858663ad47b94de59fb643176261c7d53b34f3db2ee5a512d3e2c79d11-480.webp","dcf5d182ca12"],"assets/posters/2125.webp":["8bc4989e1707a9129c5ff13eae724c6d069e7296070410864e349435106003de-480.webp","97409d432aec"],"assets/posters/2126.webp":["330a934ee208bd2e264a51b78ee82cf5d6a9578111e4963ee99a1fde80b30296-480.webp","a9002c9ad82b"],"assets/posters/2127.webp":["67b83abe2c388bdfb0e02eb2288e8bfdc8c246bef998c0d1350b24ad2330fb13-480.webp","31a5ce0609ae"],"assets/posters/2129.webp":["9d64c2f9729ec1b3ce6a9c30c19f61f23d70bbc036b9412f01d7bb0b0b902955-480.webp","68aaa2f53fe7"],"assets/posters/2130.webp":["2731a75fcb59e551a8b32a93c33a32143abf0a0e9010f25236bb119057147a5d-480.webp","903e36d8c98f"]};
function cardThumbUrl(src){
 if(fileEdition||!src||typeof src!=='string')return '';
 try{
  const u=new URL(src,document.baseURI),base=new URL('assets/',document.baseURI);
  let key='';
  if(u.origin===base.origin&&u.pathname.startsWith(base.pathname))key='assets/'+u.pathname.slice(base.pathname.length);
  else if(u.origin==='https://wikidorama.online'&&/^\/media\/[a-f0-9]{64}\.webp$/.test(u.pathname)&&!u.search)key=u.pathname;
  const row=Object.hasOwn(cardThumbs,key)?cardThumbs[key]:null;
  if(!row||(u.search&&u.search!=='?v='+row[1]))return '';
  return 'assets/thumbs/'+row[0];
 }catch{return ''}
}
function cardThumbAttrs(src){const thumb=cardThumbUrl(src);return thumb?' srcset="'+esc(thumb)+'" data-card-thumb="1"':''}
const art=d=>fileEdition?fileCover(d):!localEdition&&d.cover?mediaURL(d.cover):preferredPoster(d,storedArt(d.id)||cataloguePosterProxy(d)||privateMediaImage('poster',d.id)||publisherPosters[d.id]||d.poster||'icon.svg');
const available=d=>!!d&&!d.hidden,visible=()=>dramas.filter(available);
const movie=id=>dramas[id-1];
let identity,ticket,viewer={},prefs={},report={},auth={},ratings=[],popular=[],online=false,oldDrafts={};
function local(name,def){
 try{return JSON.parse(localStorage.getItem(localKey+name))??def}catch{return def}
}
function persist(name,value){
 try{localStorage.setItem(localKey+name,JSON.stringify(value));if(account&&['_notes','_privateRatings'].includes(name))queueProfile();return true}catch{message('Память недоступна. Прогресс сохранится до закрытия страницы.');return false}
}
async function rpc(op,fields={}){
 if(localEdition||personalMode()&&op!=='load')throw Error('Общий сервис недоступен. Изменения не опубликованы.');
 if(ownerSite&&(!ticket||ticket.exp<Date.now()+30000)){
  const r=await fetch('/api/permit',{method:'POST',headers:{'Content-Type':'application/json','X-Wiki-Editor':'1'},referrerPolicy:'strict-origin',body:JSON.stringify({key:identity})});
  if(!r.ok)throw Error('Открой панель под аккаунтом владельца');
  ticket=await r.json();
 }
 const r=await serviceRequest(op,JSON.stringify({op,key:identity,ticket,...fields,profileKey:['load','rate','actor.rating','actor.rate','reviews','feedback','revise','remove','comment.report','myPosts','myCard','react','publishCard','problem','community.list','community.feed','community.state','community.follow','club.feed','club.post','club.publish','club.comments','club.comment','club.react','club.vote','club.image','club.report','club.moderate','club.leaders','club.awards','club.claim'].includes(op)?account?.key:undefined}));
 let result;
 try{result=await r.json()}catch{const e=Error('Некорректный ответ сервиса');e.status=r.status;throw e}
 if(!r.ok||result.error){const e=Error(result.error||'Нет подключения к каталогу');e.status=r.status;throw e}
 return result;
}
const defaultBanners=[130,74,111],coverHero=d=>art(d);
let basicSets,stock;
function applyData(data){
 if(!stock){stock=copyData(dramas);basicSets=copyData(collections)}
 dramas.splice(0,dramas.length,...copyData(stock));
 for(const [k,d] of Object.entries(data.items)){
  const previous=movie(+k);
  dramas[k-1]={profile:'0121',alias:'',...previous,...d,id:+k};
  if(d.plot&&d.plot!==previous?.plot){dramas[k-1].plotAvailable=true;dramas[k-1].plotSource=null;}
 }
 setActorRecords(data.actors||{});rebuildManualActorPhotos();
 basicSets=buildCollectionIndex(dramas);refreshRecentCollection(dramas);
 prefs=data.prefs||{heroes:[],sets:[],hiddenSets:[],event:true,name:'',greeting:''};
 popular=data.hits;ratings=data.votes;
 const setDefs=prefs.sets.map((c,i)=>({...c,key:'custom'+i,color:['#6B484A','#80534B','#236770'][i%3]}));
 collections.splice(0,collections.length,...[...setDefs,...basicSets.filter(c=>!prefs.hiddenSets.includes(c.key))].map(c=>({...c,ids:c.ids.filter(id=>available(movie(id)))})).filter(c=>c.ids.length));
 countries.splice(0,countries.length,...new Set(visible().map(d=>d.country)));
 genres.splice(0,genres.length,...[...new Set(visible().flatMap(d=>d.genre.split(', ')))].sort());
 const list=(prefs.heroes.length?prefs.heroes:defaultBanners.map(id=>({id}))).filter(h=>available(movie(h.id)));
 cards.splice(0,cards.length,...list.map(({id,image})=>{
   const d=movie(id);
   return [image?mediaURL(image):coverHero(d),esc(d.title),'',esc([d.year,d.country,d.genre].join(' · ')),d.videos?.length?'Смотреть':'О дораме','data-open="'+id+'"',id];
 }),[festival()?'assets/winter.webp':'assets/feature-1.webp','Дорама-метр','','15 вопросов · каждый раз новый подбор','Начать подбор','data-quiz']);
 current%=cards.length;
 document.body.classList.toggle('no-event',!festival());
}
// Boot restores the correct account and its catalogue before showing cards.
 // Background refreshes are reconciled only when their visible data changes.
let loadGeneration=0,initialLink=true,catalogChecked=false;
let startupHydrating=false,startupPainted=false,startupDirty=false,startupHomeDirty=false,lastCatalogSnapshot=null;
const emptyCatalogue=()=>({items:{},actors:{},prefs:null,hits:[],votes:[]});
function catalogueFingerprint(data){
 return JSON.stringify([data.items||{},data.actors||{},data.prefs||null,data.hits||[],data.votes||[]]);
}
function applyCatalogSnapshot(data){
 const next=catalogueFingerprint(data);
 if(next===lastCatalogSnapshot)return false;
 applyData(data);lastCatalogSnapshot=next;return true;
}
function deferStartupRender(home=false){
 if(!startupHydrating)return false;
 startupDirty=true;startupHomeDirty||=home;return true;
}
function loadScopedCatalogCache(){
 if(localEdition)return;
 try{const cached=local('_catalog',null);if(cached&&cached.items&&Array.isArray(cached.hits)&&Array.isArray(cached.votes))applyCatalogSnapshot(cached)}catch{}
}
function refreshCatalogView(rebuildHome=false){
 const top=scrollY;
 if(page==='home'&&rebuildHome||activeSet||location.hash.startsWith('#custom')){
  navigate(location.hash.startsWith('#custom')?location.hash.slice(1):routeKey(),true);
 }else drawList();
 scrollTo(0,top);
}
function catalogDeepLink(final=false){
 if(!initialLink)return;
 const hash=location.hash,match=hash.match(/^#dorama-(\d+)$/);
 if(!modal.open&&(hash==='#calendar'||/^#(viewer-|year-)/.test(hash)||match&&available(movie(+match[1])))){
  deepLink();initialLink=false;
 }else if(final||modal.open||!match)initialLink=false;
}
async function loadCatalog(quiet=false,bootRequest=false){
 if(localEdition){catalogChecked=true;return false}
 // Auth/profile callbacks during startup all converge on the final scoped read.
 if(startupHydrating&&!bootRequest)return false;
 const caller=account,scope=localKey,device=identity,version=++loadGeneration,recovered=!online&&!initialLink;
 const wasOnline=online,wasEditor=editor,wasChecked=catalogChecked;
 const currentRequest=()=>caller===account&&scope===localKey&&device===identity&&loadGeneration===version;
 let changed=false,heroChanged=false;
 try{
  const data=await rpc('load');
  if(!currentRequest())return false;
  if(!data.person)throw Error();
  auth=data;editor=data.editor;online=true;catalogChecked=true;
  const {items,actors,prefs,hits,votes}=data;
  persist('_catalog',{items,actors,prefs,hits,votes:votes.map(v=>({...v,mine:0}))});
  const oldHero=typeof cards==='undefined'?'':JSON.stringify(cards);
  changed=applyCatalogSnapshot(data);
  heroChanged=changed&&oldHero!==(typeof cards==='undefined'?'':JSON.stringify(cards));
  watchCatalog(true);
  if(recovered&&!startupHydrating){
   retryPosters();
   const retry=modal.open&&modal.querySelector('[data-post-retry]');
   if(retry)retry.click();
  }
  if(ownerSite)fetch('/api/catalog').then(r=>r.json()).then(r=>oldDrafts=r.items||{}).catch(()=>{});
 }catch(error){
  if(!currentRequest())return false;
  online=false;catalogChecked=true;watchCatalog(false,error?.status);
  if(!quiet){
   const code=Number.isInteger(error?.status)?' (HTTP '+error.status+')':error?.name==='TimeoutError'||error?.name==='AbortError'?' (время ожидания истекло)':' (нет ответа сервера)';
   message('Не удалось синхронизировать каталог'+code+'. Комментарии временно недоступны. Пробуем подключиться снова.');
  }
  if(!startupHydrating&&!account&&modal.open&&modal.querySelector('#reviews')&&!modal.querySelector('#feedback textarea')?.value){
   const currentFilm=movie(+modal.dataset.titleId);
   if(currentFilm){reviews(currentFilm);voteView(currentFilm)}
  }
  if(quiet&&recovered)return false;
 }
 const modeChanged=wasOnline!==online||wasEditor!==editor||wasChecked!==catalogChecked;
 if(changed||modeChanged){
  if(!deferStartupRender(heroChanged))refreshCatalogView(heroChanged);
 }
 if(!startupHydrating)catalogDeepLink(true);
 if(changed&&!startupHydrating&&typeof refreshSharedImages==='function')refreshSharedImages();
 return online;
}
function setIdentity(){
 identity=local('_identity',null)||Array.from(crypto.getRandomValues(new Uint8Array(32)),x=>x.toString(16).padStart(2,'0')).join('');
 persist('_identity',identity);
 ticket=null;auth={};editor=false;
}
function boot(){
 startupHydrating=true;startupPainted=false;startupDirty=false;startupHomeDirty=false;
 document.addEventListener('error',imageFallback,true);monitorArt();
 window.addEventListener('online',()=>{retryPosters();loadCatalog(true);if(account?.pending&&!account.conflict)flushProfile().catch(()=>{})});
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)retryPosters()});
 watchAppearance();setIdentity();if(typeof installPullRefresh==='function')installPullRefresh();
 const initial=emptyCatalogue();
 catalogChecked=localEdition;
 try{applyCatalogSnapshot(localEdition?initial:local('_catalog',initial))}catch{applyCatalogSnapshot(initial)}
 saved=decode(JSON.stringify([...saved]));try{saved=decode(localStorage.getItem(localKey))}catch{}
 const winter=local('_winter_'+season(new Date()),{});for(const k of winter.earned||[])earned.add(k);
 loadDevicePerson();startProfile();updateViewer();
 const showInitial=()=>{
  if(startupPainted)return;
  startupPainted=true;
  navigate(typeof pairingCode!=='undefined'&&pairingCode?'profile':location.hash.slice(1)||'home',true);
  catalogDeepLink(false);
  if(window.wikiOpened)window.wikiOpened();
  else{document.getElementById('opening')?.remove();document.documentElement.classList.remove('opening')}
  // If a slow server finishes later, only changes after this paint require reconciliation.
  startupDirty=false;startupHomeDirty=false;
 };
 if(!vk) $('footer').insertAdjacentHTML('beforeend','<a href="https://vk.ru/app54996619">Открыть в ВК</a>');
 document.addEventListener('visibilitychange',()=>{if(!document.hidden&&(!modal.open||!online||typeof newVKProfileScope!=='undefined'&&newVKProfileScope))loadCatalog(true)});
 // Bound the splash: an offline or slow network must never stop the site opening.
 let remembered=false;try{remembered=!!localStorage.getItem(rememberKey())}catch{}
 const hasSession=!!(vk||typeof socialSession==='function'&&socialSession()||remembered);
 const deadline=setTimeout(showInitial,hasSession?2800:1800);
 if(fileEdition||localEdition&&!hasSession)showInitial();
 (async()=>{
  try{
   if(!fileEdition&&(!localEdition||vk||location.hostname==='regos24.github.io'))await connectProfile();
   await loadCatalog(false,true);
  }catch(error){console.warn('Wiki Dorama: startup sync',error?.name||'Error')}
  finally{
   clearTimeout(deadline);
   startupHydrating=false;
   if(!startupPainted)showInitial();
   else if(startupDirty)refreshCatalogView(startupHomeDirty);
   catalogDeepLink(true);
   if(typeof handlePairAfterBoot==='function')handlePairAfterBoot();
  }
 })();
}

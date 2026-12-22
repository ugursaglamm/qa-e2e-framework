# Test Stratejisi: qa-e2e-framework (Sauce Demo)

> **Durum notu:** Bu doküman hedef stratejiyi anlatır. Şu an repoda yalnızca bir E2E test (`tests/cart.spec.ts`, sepete ürün ekleme) ve bir CI workflow'u (`.github/workflows/playwright.yml`) var. Henüz yapılmayanlar **[Planlandı]** olarak işaretlidir.

## 1. Kapsam ve hedef
- Kapsam: saucedemo.com üzerinde giriş, ürün listeleme, sepet ve ödeme (checkout) yolculukları; tüm kullanıcı rolleri (§3) ve sipariş çıktısının (onay sayfası, fatura) doğrulanması (§3.2).
- Kapsam dışı: API ve performans testi (demo sitenin açık bir API'si yok), sosyal medya bağlantıları, mobil görünüm (faz 2).
- Kalite hedefi: kritik yolculukların %100'ü otomatik, ana dalda geçme oranı ≥ %98, flaky < %2, pipeline < 5 dk.

## 2. Risk analizi (olasılık × etki)
Ölçek: Olasılık (O) ve Etki (E) 1-5. Skor = O × E. Sıralama skora göre; yüksek skor önce test edilir.

| Risk | O | E | Skor | Test seviyesi | Azaltma | Durum |
|---|---|---|---|---|---|---|
| Boş sepetle sipariş oluşturulabilir | 5 | 4 | 20 | E2E | Boş sepetle checkout denemesi; site hatası olduğu için `@known-issue` + `test.fail()`, GitHub Issue açılır | **Bulundu** (keşif testi, 2026-12-22); otomasyon planlandı |
| Ödeme toplamı / vergi yanlış hesaplanır | 3 | 5 | 15 | Birim (fiyat/vergi yardımcısı) + E2E | Checkout E2E'de ara toplam + vergi + toplam doğrulaması | Planlandı |
| Sepetteki ürün / adet / fiyat tutarsız | 3 | 4 | 12 | E2E | Ekleme, çıkarma ve rozet sayısı E2E | Kısmen: ekleme var |
| Kilitli kullanıcı giriş yapabilir | 2 | 5 | 10 | E2E | `locked_out_user` ile negatif giriş testi | Planlandı |
| Sipariş çıktısı (onay / fatura) içeriği yanlış | 2 | 5 | 10 | E2E | Onay sayfası ve (varsa) indirilen fatura içeriği, sepet ve ödeme verisiyle karşılaştırılır (§3.2) | Planlandı |
| Ödeme formu doğrulaması eksik (boş alan) | 3 | 3 | 9 | E2E (parametreli) | Negatif senaryolar | Planlandı |
| Hedef site erişilemez / değişir (dış bağımlılık) | 3 | 3 | 9 | Test değil: CI ve giriş kriteri | Retry (CI'da 2), trace, erişim kontrolü giriş kriterinde | Kısmen: retry ve trace config'de |
| Role özgü davranış bozuk (`problem_user`, `error_user`, `visual_user`, `performance_glitch_user`) | 3 | 3 | 9 | E2E (parametreli) | Rol matrisi (§3.1); bilinen hatalar ayrı etiketle izlenir | Planlandı |
| Sıralama / filtre hatalı | 2 | 3 | 6 | E2E (nightly) | Nightly E2E | Planlandı |

Metrik hesaplayıcının kendisi birim seviyesinde test edilir (`scripts/qualityMetrics.test.ts`, 10 test).

Not: `problem_user`, `error_user`, `visual_user` ve `performance_glitch_user` sitenin bilerek hatalı bıraktığı hesaplardır. Ana paketten ayrı, bilinen hata olarak ele alınacak; flaky sayılmaz **[Planlandı]**.

## 3. Test seviyeleri
- **Birim:** Yardımcı fonksiyonlar (ör. fiyat dönüştürme), tarayıcısız. [Planlandı; henüz yardımcı fonksiyon yok.]
- **E2E (Playwright):** Kritik yolculuklar, Page Object + fixture ile; her test < 30 sn, toplam paket < 5 dk. Mevcut: tek test, Page Object kullanmıyor. [Geçiş planlandı]
- **Erişilebilirlik:** axe taraması, PR'da ana sayfalarda. [Planlandı]
- **Keşif testi:** Yeni özellik eklenmeden önce charter ile zaman kutulu oturum (ilk oturum 60 dk yapıldı, bkz. §3.3). Mevcut durum: 1 oturum yapıldı, düzenli takvim [Planlandı]
- **Kontrat / API / yük / güvenlik:** Kapsam dışı (bkz. §1).

### 3.1 Rol (kullanıcı tipi) matrisi [Planlandı]
Sauce Demo'da yetki farkı yoktur; "rol" = demo kullanıcı tipidir. Ortak şifre CI secret / ortam değişkeninden okunur. Parametreli test, her rol için aynı yolculuğu çalıştırır:

| Rol | Beklenen davranış | Test |
|---|---|---|
| `standard_user` | Giriş, sepet, ödeme sorunsuz | Ana paket (tam yolculuk) |
| `locked_out_user` | Giriş reddedilir, hata mesajı görünür | Negatif giriş testi |
| `problem_user` | Bilinen hatalar: yanlış ürün görselleri, sepet/ödeme formu sorunları | Ayrı etiket (`@known-issue`); beklenen hata `test.fail()` ile işaretlenir |
| `performance_glitch_user` | Giriş yavaş ama başarılı | Süre eşiği gevşetilmiş giriş + sepet testi |
| `error_user` | Bazı işlemlerde (ör. sepetten çıkarma, ödeme bitirme) hata verir | `@known-issue`; beklenen hata belgelenir |
| `visual_user` | İşlev doğru, görsel/yerleşim farkları | Fonksiyonel doğrulama; görsel regresyon faz 2 |

Her rol için en az: giriş sonucu + sepete ürün ekleme. Tam ödeme yolculuğu `standard_user` ile zorunlu, diğer rollerde bilinen hatalar belgelendikten sonra eklenir.

### 3.2 Sipariş çıktısı ve fatura doğrulaması [Planlandı]
Doğrulanacak: siparişte görünen ürün adı, adet, ara toplam, vergi ve toplamın sepet/ödeme özetiyle birebir aynı olması.
- **Onay sayfası (mevcut özellik):** `checkout-complete` sayfasında teşekkür mesajı + özet (ara toplam, vergi, toplam) sepetteki verilerle karşılaştırılır.
- **Fatura indirme:** Sauce Demo'da fatura/PDF indirme özelliği **yoktur**; bu test hedef sitede şu an yazılamaz. Fatura özelliği olan bir ortama geçilirse (veya site eklerse): Playwright `page.waitForEvent('download')` ile dosya indirilir, dosya adı/türü kontrol edilir, içerik (sipariş no, kalemler, ara toplam, vergi, toplam) ödeme özetiyle karşılaştırılır. İndirilen dosya testin geçici dizinine yazılır, repoya eklenmez.
- Risk: Sipariş çıktısı yanlışsa kullanıcı veya muhasebe yanlış tutarla karşılaşır (E=5); skor 10 olduğu için çıkış kriterindeki kritik yolculuk kapsamına dahildir.

### 3.3 Keşif testi: ilk oturum (2026-12-22)
Charter, süre ve bulgular: `docs/kesif-testi-2026-12-22.md`. Sonuç: 3 bulgu. B-1 boş sepetle sipariş oluşturulabiliyor (yüksek; risk tablosunda skor 20 ile en üste alındı). B-2 ürün başlık ve açıklamalarında kod benzeri ifadeler (düşük; seçicilerde özel karakter kaçırma gerektirir). B-3 aynı üründen birden fazla eklenemiyor (düşük-orta; adet doğrulaması bu yüzden yalnızca adet = 1 durumunu kapsar).

## 4. Ortam ve test verisi
- Ortam: yalnızca saucedemo.com (herkese açık demo). Staging yok.
- Veri: sitenin herkese açık demo hesapları (`standard_user`, `locked_out_user` vb.). Gerçek kişisel veri kullanılmaz.
- Gizli bilgi gerektiğinde ortam değişkeni / CI secret; repoya yazılmaz.
- Testler birbirinden bağımsız: her test kendi oturumunu açar, paylaşılan duruma güvenmez.

## 5. Giriş / çıkış kriterleri
- **Giriş:** Kod derleniyor, bağımlılıklar kurulu, hedef site erişilebilir.
- **Çıkış (birleştirme için):** Kritik yolculuk testleri yeşil, açık kritik hata yok, yeni test flaky değil (yerelde 3 ardışık geçiş).
- Açık orta/düşük öncelikli hatalar bilinen sorun olarak README'ye yazılır.
- **Go / no-go (birleştirme kararı):** Repo sahibi karar verir.
  - **Go:** Çıkış kriterlerinin tamamı sağlanmış, `npm run metrics` eşiklerde (§6) ve açık kritik hata yok.
  - **No-go:** Kritik yolculuk testi kırmızı, metrik eşiği aşılmış veya yeni test flaky. Düzeltilene kadar birleştirilmez.
  - **Şartlı go:** Yalnızca bilinen site hatası (`@known-issue`) kaldıysa; hata GitHub Issue olarak kayıtlı ve README'de listelenmiş olmalı.

## 6. Metrikler ve raporlama
| Metrik | Hedef | Neden bu eşik | Şu anki durum |
|---|---|---|---|
| Geçme oranı (ana dal) | ≥ %98 | Test sayısı azken tek hata oranı çok düşürür. Pratikte hedef %100, %98 yalnızca demo sitenin geçici erişim sorunlarına pay bırakır. | `npm run metrics` hesaplar, CI'da her koşuda çalışır |
| Flaky test oranı | < %2 | Güvenilirlik için sıkı tutuldu. Test sayısı arttıkça anlamlı olacak; 1 test için ölçülemez. | Hesaplanıyor (1 test × 3 tarayıcı; anlamlı değil, bkz. neden) |
| Pipeline süresi | < 5 dk | Geliştiricinin PR sonucunu beklemeye değer bulacağı süre. Şu an 3 tarayıcıda çalışıyor; aşılırsa tarayıcı sayısı veya paralellik gözden geçirilir. | Ölçülüyor: son 3 koşu medyan 1,5 dk (testler ~6 sn; kalanı kurulum) |
| Kritik yolculuk kapsamı | %100 | Risk tablosundaki skoru ≥ 10 olan her riskin en az bir testi olmalı. | Düşük: ödeme, kilitli kullanıcı, diğer roller ve sipariş çıktısı doğrulaması yok, sepet kısmen |

- Hesaplama: `scripts/qualityMetrics.ts`, Playwright JSON raporundan (`test-results/results.json`) geçme/flaky/süre değerlerini çıkarır, eşik aşılırsa CI adımını kırar. Geçmiş Actions koşuları için: `gh api "repos/OWNER/REPO/actions/runs?per_page=100" --jq '.workflow_runs' > test-results/runs.json` sonra `npm run metrics -- test-results/results.json --runs test-results/runs.json`. Script'in kendi testleri: `npm run test:metrics`.
- Raporlama: Playwright HTML raporu CI'da artifact olarak saklanır (30 gün). Aylık kısa özet: kapsam, flaky testler, açık riskler **[Planlandı]**.

## 7. Roller ve iletişim
- Repo sahibi: strateji, risk analizi, test yazımı ve bakımı, sürüm kararı.
- Araçlar: Playwright + TypeScript, GitHub Actions, HTML rapor.
- Hata takibi: GitHub Issues.

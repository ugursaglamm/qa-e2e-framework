# Test Stratejisi: qa-e2e-framework (Sauce Demo)

> **Durum notu:** Bu doküman hedef stratejiyi anlatır. Şu an repoda yalnızca bir E2E test (`tests/cart.spec.ts`, sepete ürün ekleme) ve bir CI workflow'u (`.github/workflows/playwright.yml`) var. Henüz yapılmayanlar **[Planlandı]** olarak işaretlidir.

## 1. Kapsam ve hedef
- Kapsam: saucedemo.com üzerinde giriş, ürün listeleme, sepet ve ödeme (checkout) yolculukları; tüm kullanıcı rolleri (§3) ve sipariş çıktısının (onay sayfası, fatura) doğrulanması (§3.2).
- Kapsam dışı: API ve performans testi (demo sitenin açık bir API'si yok), sosyal medya bağlantıları, mobil görünüm (faz 2).
- Kalite hedefi: kritik yolculukların %100'ü otomatik, ana dalda geçme oranı ≥ %98, flaky < %2, pipeline < 5 dk.

## 2. Risk analizi (olasılık × etki)
Ölçek: Olasılık (O) ve Etki (E) 1-5. Skor = O × E. Sıralama skora göre; yüksek skor önce test edilir.

| Risk | O | E | Skor | Azaltma | Durum |
|---|---|---|---|---|---|
| Ödeme toplamı / vergi yanlış hesaplanır | 3 | 5 | 15 | Checkout E2E'de ara toplam + vergi + toplam doğrulaması | Planlandı |
| Sepetteki ürün / adet / fiyat tutarsız | 3 | 4 | 12 | Ekleme, çıkarma ve rozet sayısı E2E | Kısmen: ekleme var |
| Kilitli kullanıcı giriş yapabilir | 2 | 5 | 10 | `locked_out_user` ile negatif giriş testi | Planlandı |
| Ödeme formu doğrulaması eksik (boş alan) | 3 | 3 | 9 | Negatif senaryolar, parametreli test | Planlandı |
| Hedef site erişilemez / değişir (dış bağımlılık) | 3 | 3 | 9 | Retry (CI'da 2), trace, erişim kontrolü giriş kriterinde | Kısmen: retry ve trace config'de |
| Sipariş çıktısı (onay / fatura) içeriği yanlış | 2 | 5 | 10 | Sipariş sonrası onay sayfası ve (varsa) indirilen fatura içeriği, sepet ve ödeme verisiyle karşılaştırılır (§3.2) | Planlandı |
| Role özgü davranış bozuk (`problem_user`, `error_user`, `visual_user`, `performance_glitch_user`) | 3 | 3 | 9 | Rol matrisi (§3.1); bilinen hatalar ayrı proje/etiketle izlenir | Planlandı |
| Sıralama / filtre hatalı | 2 | 3 | 6 | Nightly E2E | Planlandı |

Not: `problem_user`, `error_user`, `visual_user` ve `performance_glitch_user` sitenin bilerek hatalı bıraktığı hesaplardır. Ana paketten ayrı, bilinen hata olarak ele alınacak; flaky sayılmaz **[Planlandı]**.

## 3. Test seviyeleri
- **Birim:** Yardımcı fonksiyonlar (ör. fiyat dönüştürme), tarayıcısız. [Planlandı; henüz yardımcı fonksiyon yok.]
- **E2E (Playwright):** Kritik yolculuklar, Page Object + fixture ile; her test < 30 sn, toplam paket < 5 dk. Mevcut: tek test, Page Object kullanmıyor. [Geçiş planlandı]
- **Erişilebilirlik:** axe taraması, PR'da ana sayfalarda. [Planlandı]
- **Keşif testi:** Yeni özellik eklenmeden önce 1 oturum × 45 dk, charter ile. [Planlandı]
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

## 4. Ortam ve test verisi
- Ortam: yalnızca saucedemo.com (herkese açık demo). Staging yok.
- Veri: sitenin herkese açık demo hesapları (`standard_user`, `locked_out_user` vb.). Gerçek kişisel veri kullanılmaz.
- Gizli bilgi gerektiğinde ortam değişkeni / CI secret; repoya yazılmaz.
- Testler birbirinden bağımsız: her test kendi oturumunu açar, paylaşılan duruma güvenmez.

## 5. Giriş / çıkış kriterleri
- **Giriş:** Kod derleniyor, bağımlılıklar kurulu, hedef site erişilebilir.
- **Çıkış (birleştirme için):** Kritik yolculuk testleri yeşil, açık kritik hata yok, yeni test flaky değil (yerelde 3 ardışık geçiş).
- Açık orta/düşük öncelikli hatalar bilinen sorun olarak README'ye yazılır.

## 6. Metrikler ve raporlama
| Metrik | Hedef | Neden bu eşik | Şu anki durum |
|---|---|---|---|
| Geçme oranı (ana dal) | ≥ %98 | Test sayısı azken tek hata oranı çok düşürür. Pratikte hedef %100, %98 yalnızca demo sitenin geçici erişim sorunlarına pay bırakır. | Ölçülmüyor |
| Flaky test oranı | < %2 | Güvenilirlik için sıkı tutuldu. Test sayısı arttıkça anlamlı olacak; 1 test için ölçülemez. | Ölçülmüyor |
| Pipeline süresi | < 5 dk | Geliştiricinin PR sonucunu beklemeye değer bulacağı süre. Şu an 3 tarayıcıda çalışıyor; aşılırsa tarayıcı sayısı veya paralellik gözden geçirilir. | Ölçülmedi |
| Kritik yolculuk kapsamı | %100 | Risk tablosundaki skoru ≥ 10 olan her riskin en az bir testi olmalı. | Düşük: ödeme, kilitli kullanıcı, diğer roller ve sipariş çıktısı doğrulaması yok, sepet kısmen |

- Raporlama: Playwright HTML raporu CI'da artifact olarak saklanır (30 gün). Aylık kısa özet: kapsam, flaky testler, açık riskler **[Planlandı]**.

## 7. Roller ve iletişim
- Repo sahibi: strateji, risk analizi, test yazımı ve bakımı, sürüm kararı.
- Araçlar: Playwright + TypeScript, GitHub Actions, HTML rapor.
- Hata takibi: GitHub Issues.

# Test Stratejisi: qa-e2e-framework

Kapsam: Sauce Demo (saucedemo.com), herkese açık demo e-ticaret uygulaması.

> **Durum notu:** Bu doküman hedef stratejiyi anlatır. Şu an repoda yalnızca bir E2E test (`tests/cart.spec.ts`, sepete ürün ekleme) ve bir CI workflow'u (`.github/workflows/playwright.yml`) var. Henüz yapılmayanlar "Planlandı" olarak işaretlidir.

## 1. Amaç
Kritik kullanıcı yolculuklarının (giriş, ürün listeleme, sepet, ödeme) her değişiklikte otomatik doğrulanması. Hedef: hızlı, kararlı ve okunabilir bir E2E paketi.

## 2. Risk matrisi
| Özellik | Olasılık | Etki | Öncelik | Test yaklaşımı | Durum |
|---|---|---|---|---|---|
| Giriş (geçerli/kilitli kullanıcı) | Orta | Yüksek | Yüksek | Her PR'da E2E | Kısmen: geçerli giriş sepet testinin içinde yapılıyor; kilitli kullanıcı senaryosu planlandı |
| Sepete ekleme / çıkarma | Orta | Yüksek | Yüksek | Her PR'da E2E | Kısmen: ekleme var, çıkarma planlandı |
| Ödeme akışı | Orta | Yüksek | Yüksek | Her PR'da E2E | Planlandı |
| Ürün sıralama / filtre | Düşük | Orta | Orta | Nightly | Planlandı (nightly zamanlaması CI'da henüz yok) |
| Sosyal medya bağlantıları | Düşük | Düşük | Düşük | Test edilmez | - |

## 3. Test seviyeleri
- **Birim:** Yardımcı fonksiyonlar (ör. fiyat dönüştürme), tarayıcısız. *Planlandı; henüz yardımcı fonksiyon yok.*
- **E2E (Playwright):** Kritik yolculuklar, Page Object ile. *Mevcut: tek test, Page Object kullanmıyor. Page Object ve fixture'lara geçiş planlandı.*
- **Erişilebilirlik:** axe taraması, ana sayfalarda. *Planlandı.*
- API ve performans bu repoda kapsam dışı (demo site).

## 4. Giriş / çıkış kriterleri
- **Giriş:** Kod derleniyor, bağımlılıklar kurulu, hedef site erişilebilir.
- **Çıkış:** Kritik yolculuk testlerinin tamamı yeşil, açık kritik hata yok, flaky oranı %2 altında.

## 5. Ortam ve veri
- Hedef: saucedemo.com. Kullanıcılar sitenin herkese açık demo hesapları.
- Gizli bilgi gerektiğinde ortam değişkeni / CI secret; repoya yazılmaz.

## 6. Metrikler
| Metrik | Hedef | Neden bu eşik | Şu anki durum |
|---|---|---|---|
| Geçme oranı (ana dal) | ≥ %98 | Test sayısı az olduğundan tek bir hata oranı çok düşürür. Pratikte hedef %100, %98 yalnızca dış kaynaklı geçici sorunlara (demo site erişimi) pay bırakır. | Ölçülmüyor |
| Flaky test oranı | < %2 | Güvenilirlik için sıkı tutuldu. Test sayısı arttıkça anlamlı hale gelecek; şimdilik 1 test için %2 ölçülemez. | Ölçülmüyor |
| Pipeline süresi | < 5 dk | Geliştiricinin PR sonucunu beklemeye değer bulacağı süre. Şu an 3 tarayıcıda çalışıyor; süre aşılırsa tarayıcı sayısı veya paralellik gözden geçirilir. | Ölçülmedi |
| Kritik yolculuk kapsamı | %100 | Risk matrisindeki yüksek öncelikli 3 özelliğin hepsinin en az bir testi olmalı. | Düşük: ödeme ve kilitli kullanıcı yok, sepet kısmen |

## 7. Araçlar ve roller
Playwright + TypeScript, GitHub Actions, HTML rapor. Testleri yazan ve bakımını yapan: repo sahibi.

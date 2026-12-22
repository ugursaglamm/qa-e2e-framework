# Kalite Raporu: qa-e2e-framework (Sauce Demo)
**Dönem:** 20-22 Aralık 2026 (hafta 52) · **Hazırlayan:** Uğur Sağlam

## Özet
Otomasyon temeli kuruldu ve çalışıyor, ancak kapsam henüz çok dar: şu an tek bir E2E test var (sepete ürün ekleme). Mevcut test kararlı, ama kritik yolculukların çoğu (ödeme, kilitli kullanıcı, sipariş çıktısı) henüz otomatik değil. Keşif testinde 3 bulgu çıktı; biri yüksek önemde.

## Trend (CI, son 3 koşu)
| Metrik | Hedef | Şu an |
|---|---|---|
| Geçme oranı | ≥ %98 | %100 (3/3 koşu başarılı) |
| Flaky oranı | < %2 | %0 (tek testle anlamlı değil) |
| Pipeline süresi | < 5 dk | medyan 1,5 dk |
| Kritik yolculuk kapsamı | %100 | Düşük: skoru ≥ 10 olan 5 riskten hiçbiri tam kapalı değil |

Not: Veri 2 günlük ve 3 koşudan oluşuyor, bu yüzden bir "trend"den çok başlangıç ölçümü. Yeşil görünmesi, az testin sonucu; kalitenin yüksek olduğunu göstermez.

## En önemli 3 risk
1. **Boş sepetle sipariş oluşturulabiliyor** (skor 20, keşif testinde bulundu). İş mantığı hatası. Hedef site bizim kontrolümüzde olmadığı için düzeltemiyoruz; GitHub Issue ile kayıt altına alıp otomatik testle izlemeyi planlıyoruz.
2. **Ödeme toplamı / vergi doğrulaması yok** (skor 15). Yanlış tutar en pahalı hata türü ve şu an hiçbir test bunu kontrol etmiyor.
3. **Sepet testi yalnızca ürün eklemeyi kapsıyor** (skor 12). Çıkarma, rozet sayısı ve fiyat tutarlılığı doğrulanmıyor. Hedef sitede adet artırılamadığı için adet doğrulaması da sınırlı (bulgu B-3).

## Karar gerektiren madde
**Sonraki çalışma sırasını onaylar mısınız?** Önerim: önce ödeme akışı testi (risk 2), ardından boş sepet için bilinen-hata testi (risk 1) ve rol matrisi. Bu sıra en yüksek skorlu ve henüz testsiz riskleri kapatır.
Ek olarak: B-3 (adet artırma yok) hata mı yoksa kabul edilen bir sınır mı? Kabul edilirse Issue açılmaz.

## Ek bilgiler
- Bulgu detayları: `docs/kesif-testi-2026-12-22.md` · Strateji: `docs/test-strategy.md`
- Diğer bulgular: ürün başlık/açıklamalarında kod benzeri metin (düşük), adet artırma yok (düşük-orta).
- Fatura indirme doğrulaması bu sitede yapılamaz (özellik yok).

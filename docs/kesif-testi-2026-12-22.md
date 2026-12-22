# Keşif testi oturumu: sepet ve ödeme (2026-12-22)

- **Süre:** 60 dk
- **Yapan:** Uğur Sağlam
- **Hedef:** saucedemo.com (`standard_user`)

## Charter
Sepet ve ödeme akışını, normal yolun dışındaki durumlarda (boş sepet, eksik form, geri dönüşler) inceleyerek mantık ve doğrulama hatalarını bulmak.

## Bulgular

### B-1: Sepette ürün yokken sipariş oluşturulabiliyor
- **Beklenen:** Boş sepetle "Checkout" engellenmeli veya uyarı verilmeli.
- **Gerçekleşen:** Sepet boşken sipariş akışı tamamlanıyor ve sipariş oluşturuluyor.
- **Önem:** Yüksek. Ürünsüz sipariş, iş mantığı hatasıdır (risk tablosunda skor 20).
- **Not:** Sauce Demo hedef sitesi bizim kontrolümüzde değil; bu bir site hatasıdır, bizim kodumuzda düzeltilemez.
- **Sonraki adım:** GitHub Issue aç; E2E testini `@known-issue` + `test.fail()` ile ekle. Site düzeltilirse test "beklenmedik geçti" diyerek bunu haber verir.

### B-2: Ürün başlık ve açıklamalarında kod benzeri ifadeler var
- **Gözlem:** Açıklamalarda `carry.allTheThings()`, ürün başlığında `Test.allTheThings() T-Shirt (Red)` gibi programlama sözdizimi içeren metinler görünüyor.
- **Beklenen:** Müşteriye gösterilen başlık ve açıklama düz, anlaşılır metin olmalı.
- **Önem:** Düşük. Kozmetik/içerik sorunu, işlevi bozmuyor. Sauce Demo'nun kendi örnek içeriği olabilir.
- **Test etkisi:** Başlıkta nokta ve parantez var. Testte ürünü isme göre bulurken (regex, CSS/XPath seçici) bu karakterler özel anlam taşır, kaçırılmazsa seçici yanlış eşleşir veya hiç eşleşmez. Ürün adı sabit metin olarak (tam eşleşme) kullanılmalı veya `data-test` özniteliği tercih edilmeli.
- **Sonraki adım:** İçerik hedef sitenin kontrolünde olduğu için içerik testi yazılmaz. Bilinen sorun olarak README'ye eklenir.

### B-3: Aynı üründen birden fazla eklenemiyor
- **Gözlem:** Bir ürün sepete bir kez eklenebiliyor, adet artırma özelliği yok.
- **Beklenen (e-ticaret normu):** Müşteri aynı üründen birden fazla alabilmeli.
- **Önem:** Düşük-orta. Hata mı tasarım kararı mı belirsiz; demo sitenin bilinen bir sınırı olabilir.
- **Strateji etkisi:** Adet doğrulaması yalnızca adet = 1 durumunu kapsar; "ürün / adet / fiyat tutarsız" riskinin (skor 12) adet kısmı bu sitede test edilemez. Test, ürün adı, fiyat ve rozet sayısına odaklanır.
- **Sonraki adım:** Kullanıcıyla netleştirilir; hata sayılırsa Issue açılır, değilse "bilinen sınır" olarak not edilir.

## Özet
| # | Bulgu | Önem | Aksiyon |
|---|---|---|---|
| B-1 | Boş sepetle sipariş | Yüksek | Issue + `@known-issue` test |
| B-2 | Başlık ve açıklamalarda kod benzeri metin | Düşük | README'de bilinen sorun |
| B-3 | Adet artırma yok | Düşük-orta | Netleştir, sonra Issue veya bilinen sınır |

# 머랭케이크 레시피용 완성 사진 1장 + 단계별 사진 7장 생성 (Nano Banana, fal.ai)
# 사용 전: FAL_KEY 사용자 환경변수를 설정하세요 (키는 직접 입력)

if (-not $env:FAL_KEY) { $env:FAL_KEY = [Environment]::GetEnvironmentVariable('FAL_KEY','User') }
if (-not $env:FAL_KEY) { Write-Error "FAL_KEY 환경변수가 없습니다."; exit 1 }

$model = "fal-ai/nano-banana"
$outDir = Join-Path $PSScriptRoot "images\머랭케이크"
New-Item -ItemType Directory -Force $outDir | Out-Null

$mainStyle = "professional food photography, overhead 45-degree angle, served on a traditional Korean ceramic plate on a warm wooden table, soft natural window light, shallow depth of field, appetizing, high detail, no text, no people"
$stepStyle = "home kitchen, close-up of hands baking, soft natural window light, warm wooden counter, realistic photo, high detail, no text"

$shots = [ordered]@{
    "main"  = "A round pavlova-style meringue cake nest, crisp white shell with a marshmallowy center, topped with softly whipped cream, fresh strawberries and blueberries, a few mint leaves and a dusting of powdered sugar, $mainStyle"
    "step1" = "Drawing a 12cm circle on baking parchment with a pencil and placing it upside down on a baking tray, a clean dry stainless mixing bowl and whisk beside it, oven preheating in the background, $stepStyle"
    "step2" = "Whipping two egg whites with a pinch of salt in a stainless bowl using an electric hand mixer, loose large foamy bubbles forming, $stepStyle"
    "step3" = "Adding sugar to glossy white meringue while beating with an electric hand mixer, lifted whisk showing stiff glossy peaks with a sharp point, $stepStyle"
    "step4" = "Gently folding cornstarch, a little lemon juice and vanilla into glossy stiff meringue with a silicone spatula, $stepStyle"
    "step5" = "Spreading meringue inside a drawn circle on parchment paper with a spatula, shaping a nest with high edges and a shallow hollow center, $stepStyle"
    "step6" = "A baked crisp white meringue nest cooling inside a home oven with the oven door open, $stepStyle"
    "step7" = "Spooning softly whipped cream into a baked meringue nest and arranging fresh strawberries and blueberries on top, sifting powdered sugar, $stepStyle"
}

$headers = @{ Authorization = "Key $env:FAL_KEY"; "Content-Type" = "application/json" }

foreach ($k in $shots.Keys) {
    $body = @{ prompt = $shots[$k]; num_images = 1; output_format = "jpeg" } | ConvertTo-Json
    $bytes = [System.Text.Encoding]::UTF8.GetBytes($body)
    try {
        $res = Invoke-RestMethod -Method Post -Uri "https://fal.run/$model" -Headers $headers -Body $bytes -TimeoutSec 300
        $out = Join-Path $outDir "$k.jpg"
        Invoke-WebRequest -Uri $res.images[0].url -OutFile $out
        Write-Output "OK   $k -> $out"
    } catch {
        Write-Output "FAIL $k : $($_.Exception.Message) $($_.ErrorDetails.Message)"
    }
}

<#
    verificar-imagens.ps1
    ---------------------------------------------------------------------------
    A pergunta: as 540 fotografias sao de consumiveis (o que esta no balcao) ou
    das electronicas que o portal antigo vendia (o que NAO esta no balcao)?

    A resposta esta no nome dos ficheiros e nao precisa de base de dados
    nenhuma. As referencias do PHC dizem o que a coisa e nos 3 primeiros
    caracteres:

        OTO / OTI   toner e tinteiro ORIGINAL
        PTO / PTI   toner e tinteiro COMPATIVEL (Protoner)
        PCOL        colunas        PTEL  telemoveis
        PMAL        malas          PAUS  auscultadores

    O balcao tem 315 artigos, 301 deles OTO/OTI/PTO/PTI. Se as fotografias nao
    tiverem esses prefixos, foram tiradas para a loja errada.

    USO
        .\verificar-imagens.ps1 -Pasta "C:\...\loja\public\Produtos_Loja"

    Com a lista de referencias do balcao (opcional, da a cobertura exacta):
        No SSMS:  SELECT product_ref FROM ecom.vw_products WHERE in_stock = 1
        Botao direito na grelha -> Save Results As -> refs.csv
        .\verificar-imagens.ps1 -Pasta "..." -RefsCsv "C:\...\refs.csv"
#>

param(
    [Parameter(Mandatory = $true)]
    [string] $Pasta,

    [string] $RefsCsv
)

$ErrorActionPreference = 'Stop'

if (-not (Test-Path -LiteralPath $Pasta)) {
    Write-Host "Pasta nao encontrada: $Pasta" -ForegroundColor Red
    exit 1
}

$ficheiros = Get-ChildItem -LiteralPath $Pasta -Recurse -File |
             Where-Object { $_.Extension -match '^\.(jpg|jpeg|png|webp)$' }

if ($ficheiros.Count -eq 0) {
    Write-Host "Nenhuma imagem em $Pasta" -ForegroundColor Red
    exit 1
}

Write-Host ""
Write-Host "=== $($ficheiros.Count) imagens em $Pasta ===" -ForegroundColor Cyan


# --- 1. A PERGUNTA DECISIVA -------------------------------------------------
# Consumivel ou nao. Nada de adivinhar onde acaba a referencia e comeca o
# indice da imagem -- os 3 primeiros caracteres bastam e nao sao ambiguos.

$consumiveis = @($ficheiros | Where-Object { $_.BaseName -match '^(OTO|OTI|PTO|PTI)' })
$pct = [Math]::Round(100.0 * $consumiveis.Count / $ficheiros.Count, 1)

Write-Host ""
Write-Host "=== 1. Sao fotografias de consumiveis? ===" -ForegroundColor Cyan
Write-Host ("  toner/tinteiro (OTO,OTI,PTO,PTI) : {0,5}  ({1}%)" -f $consumiveis.Count, $pct)
Write-Host ("  tudo o resto                     : {0,5}" -f ($ficheiros.Count - $consumiveis.Count))
Write-Host ""

if ($pct -lt 20) {
    Write-Host "  >>> As fotografias NAO sao do que esta no balcao." -ForegroundColor Red
    Write-Host "  >>> Foram tiradas para o portal antigo (audio, tablets, telemoveis)." -ForegroundColor Red
    Write-Host "  >>> O trabalho de fotografia esta praticamente todo por fazer." -ForegroundColor Red
} elseif ($pct -lt 60) {
    Write-Host "  >>> Mistura. Uma parte serve; ve a cobertura exacta com -RefsCsv." -ForegroundColor Yellow
} else {
    Write-Host "  >>> As fotografias SAO do balcao. Otima noticia." -ForegroundColor Green
}


# --- 2. Por prefixo, para ver o que foi mesmo fotografado -------------------

Write-Host ""
Write-Host "=== 2. O que foi fotografado (prefixo de 4 caracteres) ===" -ForegroundColor Cyan

$ficheiros |
    Group-Object { $_.BaseName.Substring(0, [Math]::Min(4, $_.BaseName.Length)).ToUpper() } |
    Sort-Object Count -Descending |
    Select-Object -First 20 @{N='prefixo';E={$_.Name}}, @{N='imagens';E={$_.Count}} |
    Format-Table -AutoSize


# --- 3. Cobertura exacta, se a lista de referencias for dada ----------------

if (-not $RefsCsv) {
    Write-Host "Sem -RefsCsv. A seccao 1 ja responde a pergunta que interessa." -ForegroundColor DarkGray
    Write-Host ""
    return
}

if (-not (Test-Path -LiteralPath $RefsCsv)) {
    Write-Host "refs.csv nao encontrado em: $RefsCsv" -ForegroundColor Red
    Write-Host "  (no SSMS: botao direito na grelha -> Save Results As)" -ForegroundColor DarkGray
    exit 1
}

# Aceita o ficheiro com ou sem cabecalho, e com qualquer nome de coluna.
$linhas = Get-Content -LiteralPath $RefsCsv | Where-Object { $_.Trim() -ne '' }
$refs = $linhas |
        ForEach-Object { ($_ -split ',')[0].Trim().Trim('"') } |
        Where-Object { $_ -and $_ -notmatch '^(product_ref|ref)$' } |
        Select-Object -Unique

Write-Host ""
Write-Host "=== 3. Cobertura dos $($refs.Count) artigos do balcao ===" -ForegroundColor Cyan

# Resolucao so num sentido -- referencia para ficheiro. O contrario e ambiguo:
# num "PCOLJBLSTAGE3201" nao se sabe se o 1 final e da referencia ou do indice.
$indice = @{}
foreach ($f in $ficheiros) { $indice[$f.BaseName.ToUpper()] = $true }

$comFoto = New-Object System.Collections.ArrayList
$semFoto = New-Object System.Collections.ArrayList
$usadas  = @{}   # imagens que serviram para alguma coisa

foreach ($ref in $refs) {
    $r = $ref.ToUpper()
    $achou = $false

    # <ref>, <ref>1 .. <ref>10. Nao para na primeira: quero saber quantas
    # imagens ficam por usar, e para isso tenho de marcar todas.
    if ($indice.ContainsKey($r)) { $usadas[$r] = $true; $achou = $true }
    foreach ($n in 1..10) {
        $k = "$r$n"
        if ($indice.ContainsKey($k)) { $usadas[$k] = $true; $achou = $true }
    }

    if ($achou) { [void]$comFoto.Add($ref) } else { [void]$semFoto.Add($ref) }
}

$cob = [Math]::Round(100.0 * $comFoto.Count / [Math]::Max($refs.Count, 1), 1)

Write-Host ("  com fotografia : {0,5}  ({1}%)" -f $comFoto.Count, $cob)
Write-Host ("  sem fotografia : {0,5}" -f $semFoto.Count)
Write-Host ""

# E o numero que ninguem pensa em medir: imagens que nao servem para nada
# porque o artigo nao esta no balcao. Se for quase 540, fotografou-se a loja
# errada.
$orfas = $ficheiros.Count - $usadas.Count

Write-Host ("  imagens usadas por estes artigos          : {0}" -f $usadas.Count)
Write-Host ("  imagens de artigos que NAO estao no balcao : {0}" -f $orfas)
Write-Host ""

$semFoto | Sort-Object | Out-File -FilePath (Join-Path $PWD 'sem-fotografia.txt') -Encoding UTF8
Write-Host "Lista dos que faltam fotografar: sem-fotografia.txt" -ForegroundColor DarkGray
Write-Host ""
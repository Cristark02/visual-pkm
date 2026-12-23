[Console]::OutputEncoding = [System.Text.Encoding]::UTF8
$OutputEncoding = [System.Text.Encoding]::UTF8
$repo = "Cristark02/visual-pkm"
$ruta = $env:TEMP

Write-Host "Descargando estado actual de tu GitHub..." -ForegroundColor Cyan
$json = gh issue list --repo $repo --state open --json number,title
$issues = $json | ConvertFrom-Json

Write-Host "`n=== TUS TAREAS ACTUALES ===" -ForegroundColor Yellow
$issues | ForEach-Object { Write-Host "ID: $($_.number) -> $($_.title)" }
Write-Host "===========================`n"

$id_grupos = (Read-Host "1. Escribe el ID de la issue sobre los GRUPOS (solo el numero)").Trim()
$id_curvas = (Read-Host "2. Escribe el ID de la issue sobre la CURVATURA (solo el numero)").Trim()

Write-Host "`nProcesando..." -ForegroundColor Cyan

if ($id_grupos -match '^\d+$') {$c1 = "**Actualizacion tras los ultimos cambios:**`nEl problema de los saltos al cambiar el tamano no se puede verificar ahora mismo porque **ha desaparecido el tirador/boton para redimensionar los grupos**. Es necesario restaurar la funcionalidad de escalar los nodos de grupo para poder testearlo bien y dar esto por finalizado."
    [System.IO.File]::WriteAllText("$ruta\c1.md", $c1, [System.Text.Encoding]::UTF8)
    $args1 = @("issue", "comment", $id_grupos, "--repo", $repo, "--body-file", "$ruta\c1.md")
    & gh $args1
    Write-Host "OK Feedback de grupos inyectado (Issue $id_grupos)" -ForegroundColor Green
}

if ($id_curvas -match '^\d+$') {
    $c2 = "**Actualizacion sobre las conexiones:**`nAhora se pueden doblar las conexiones, pero el comportamiento geometrico no es libre. Al curvarlas, forman una especie de elipse cada vez mas fina en lugar de permitir doblarlas a placer (como una curva de Bezier clasica). Se necesita modificar la matematica del manejador para permitir libertad absoluta en el trazado."
    [System.IO.File]::WriteAllText("$ruta\c2.md", $c2, [System.Text.Encoding]::UTF8)
    $args2 = @("issue", "comment", $id_curvas, "--repo", $repo, "--body-file", "$ruta\c2.md")
    & gh $args2
    Write-Host "OK Feedback de curvatura inyectado (Issue $id_curvas)" -ForegroundColor Green
}

Write-Host "`nCerrando las issues completadas..." -ForegroundColor Cyan
$issues | ForEach-Object {
    $num = $_.number.ToString()
    if ($num -ne $id_grupos -and $num -ne $id_curvas) {
        $argsClose = @("issue", "close", $num, "--repo", $repo, "--comment", "Funcionalidad implementada y verificada correctamente. Buen trabajo.")
        & gh $argsClose
        Write-Host "OK Issue $num cerrada con exito" -ForegroundColor Green
    }
}

Write-Host "`nLimpieza y reporte completados al 100 por ciento" -ForegroundColor Cyan
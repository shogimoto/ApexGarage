"""Bundle the editable, self-contained Blender scenes in dist/."""
from pathlib import Path
from zipfile import ZipFile, ZipInfo

root = Path(__file__).resolve().parents[1]
files = sorted((root / 'blender').glob('*.blend'))
if not files:
    raise SystemExit('Keine Blender-Szenen gefunden')
bundle = root / 'dist' / 'ApexGarage-Blender.zip'
bundle.parent.mkdir(exist_ok=True)
# The .blend files are compressed already. Use stable headers across systems.
with ZipFile(bundle, 'w') as archive:
    for source in files:
        entry = ZipInfo(source.name)
        entry.create_system = 3
        entry.external_attr = 0o100644 << 16
        archive.writestr(entry, source.read_bytes())
with ZipFile(bundle) as archive:
    assert archive.namelist() == [source.name for source in files]
    for source in files:
        assert archive.read(source.name) == source.read_bytes()
print(f'{bundle.name} · {len(files)} Szenen · {bundle.stat().st_size/2**20:.2f} MiB')

# -*- mode: python ; coding: utf-8 -*-


a = Analysis(
    ['..\\..\\backend\\app.py'],
    pathex=[],
    binaries=[],
    datas=[('E:\\20-工作\\40-兼职-一面千识\\solo coder\\20260428\\Process Mining2.0\\frontend\\dist', 'frontend/dist'), ('E:\\20-工作\\40-兼职-一面千识\\solo coder\\20260428\\Process Mining2.0\\backend\\uploads', 'uploads'), ('E:\\20-工作\\40-兼职-一面千识\\solo coder\\20260428\\Process Mining2.0\\backend\\process_mining.db', '.')],
    hiddenimports=['flask', 'flask_cors', 'flask_sqlalchemy', 'pandas', 'numpy', 'matplotlib', 'networkx', 'pm4py'],
    hookspath=[],
    hooksconfig={},
    runtime_hooks=[],
    excludes=[],
    noarchive=False,
    optimize=0,
)
pyz = PYZ(a.pure)

exe = EXE(
    pyz,
    a.scripts,
    a.binaries,
    a.datas,
    [],
    name='ProcessMining',
    debug=False,
    bootloader_ignore_signals=False,
    strip=False,
    upx=True,
    upx_exclude=[],
    runtime_tmpdir=None,
    console=False,
    disable_windowed_traceback=False,
    argv_emulation=False,
    target_arch=None,
    codesign_identity=None,
    entitlements_file=None,
)

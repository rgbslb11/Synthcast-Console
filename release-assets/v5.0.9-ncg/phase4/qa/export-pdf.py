"""Convert actual shared presentation SVGs into a landscape vector PDF (no browser required)."""
from pathlib import Path
import argparse
import fitz
p=argparse.ArgumentParser();p.add_argument('directory',type=Path);p.add_argument('output',type=Path);a=p.parse_args()
files=sorted(a.directory.glob('*.svg'))
assert len(files)==8, 'All eight Chairman views expected'
doc=fitz.open()
for f in files:
    with fitz.open(f) as svg:
        with fitz.open('pdf',svg.convert_to_pdf()) as page:
            assert page.page_count==1 and page[0].rect.width>page[0].rect.height
            doc.insert_pdf(page)
doc.set_metadata({'title':'GameCast 5.0.9_NCG - Chairman Console Views','author':'SYNTHCAST GAMECAST','subject':'QA-only shared view renderings; fictional matchup; no production deployment'})
doc.save(a.output,garbage=4,deflate=True)
with fitz.open(a.output) as result:
    assert len(result)==8
    for i,page in enumerate(result):
        page.get_pixmap(matrix=fitz.Matrix(.75,.75),alpha=False).save(a.directory/f'page-{i+1:02d}.png')

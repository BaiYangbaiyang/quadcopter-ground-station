import pdfplumber

path = r'C:\Users\杨明瑞\Desktop\地面站 - 副本\匿名上位机V7.3-20240423195203\匿名通信协议V7-20210528.pdf'
with pdfplumber.open(path) as pdf:
    text = ''
    for i, page in enumerate(pdf.pages):
        t = page.extract_text()
        if t:
            text += f'--- Page {i+1} ---\n' + t + '\n'
    with open(r'C:\Users\杨明瑞\Desktop\地面站 - 副本\pdf_text.txt', 'w', encoding='utf-8') as f:
        f.write(text)
    print(f'Total pages: {len(pdf.pages)}')
    print(text[:6000])

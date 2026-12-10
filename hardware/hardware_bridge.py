import serial
import asyncio
import websockets

COM_PORT = 'COM3'
BAUD_RATE = 115200
WS_URL = 'ws://127.0.0.1:8000/ws/hardware'

async def read_serial_loop(ser, ws):
    while True:
        try:
            line = ser.readline().decode('utf-8', errors='ignore').strip()
            if line:
                await ws.send(line)
            await asyncio.sleep(0.01)
        except serial.SerialException:
            print("⚠️ Порт потерян, ждём восстановления...")
            ser.close()
            raise  # Пробрасываем наверх, чтобы main переоткрыл порт

async def main():
    while True:
        try:
            ser = serial.Serial(COM_PORT, BAUD_RATE, timeout=0.05)
            print(f"Читаем {COM_PORT}...")
            async with websockets.connect(WS_URL) as ws:
                async def write_serial():
                    async for msg in ws:
                        try:
                            ser.write((msg + '\n').encode())
                        except serial.SerialException:
                            print("⚠️ Ошибка записи, порт потерян")
                            raise
                await asyncio.gather(read_serial_loop(ser, ws), write_serial())
        except (serial.SerialException, OSError) as e:
            print(f"🔌 Потеря связи: {e}. Переподключение через 2 сек...")
            await asyncio.sleep(2)
        except Exception as e:
            print(f"❌ Ошибка: {e}. Перезапуск через 2 сек...")
            await asyncio.sleep(2)

if __name__ == "__main__":
    asyncio.run(main())
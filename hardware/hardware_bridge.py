import serial
import asyncio
import websockets

COM_PORT = 'COM3'
BAUD_RATE = 115200
WS_URL = 'ws://127.0.0.1:8000/ws/hardware'

async def main():
    ser = serial.Serial(COM_PORT, BAUD_RATE, timeout=0.05)
    lock = asyncio.Lock()
    print(f"Читаем {COM_PORT}...")

    async with websockets.connect(WS_URL) as ws:
        async def read_serial():
            while True:
                async with lock:
                    line = ser.readline().decode('utf-8', errors='ignore').strip()
                if line:
                    await ws.send(line)
                await asyncio.sleep(0.01)

        async def write_serial():
            async for msg in ws:
                try:
                    async with lock:
                        ser.write((msg + '\n').encode())
                except Exception as e:
                    print(f"Ошибка записи в порт: {e}")

        await asyncio.gather(read_serial(), write_serial())

if __name__ == "__main__":
    asyncio.run(main())
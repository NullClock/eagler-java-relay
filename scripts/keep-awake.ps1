$ErrorActionPreference = 'Stop'
Add-Type -TypeDefinition @'
using System;
using System.Runtime.InteropServices;
using System.Threading.Tasks;

public static class RelayPowerRequest {
    [DllImport("kernel32.dll")]
    private static extern uint SetThreadExecutionState(uint flags);

    [StructLayout(LayoutKind.Sequential)]
    private struct MouseInput {
        public int X;
        public int Y;
        public uint MouseData;
        public uint Flags;
        public uint Time;
        public UIntPtr ExtraInfo;
    }

    [StructLayout(LayoutKind.Explicit)]
    private struct InputUnion {
        [FieldOffset(0)] public MouseInput Mouse;
    }

    [StructLayout(LayoutKind.Sequential)]
    private struct Input {
        public uint Type;
        public InputUnion Data;
    }

    [DllImport("user32.dll", SetLastError = true)]
    private static extern uint SendInput(uint count, Input[] inputs, int size);

    private static void ResetIdleTimer() {
        // A relative move of zero resets user inactivity without moving the cursor,
        // pressing a key, or changing any permanent lock settings.
        Input[] inputs = new Input[] {
            new Input { Type = 0, Data = new InputUnion {
                Mouse = new MouseInput { X = 0, Y = 0, Flags = 0x0001 }
            } }
        };
        if (SendInput(1, inputs, Marshal.SizeOf(typeof(Input))) != 1)
            throw new InvalidOperationException("Windows rejected the idle-lock prevention request.");
    }

    public static void Hold() {
        const uint Continuous = 0x80000000;
        const uint SystemRequired = 0x00000001;
        const uint DisplayRequired = 0x00000002;
        if (SetThreadExecutionState(Continuous | SystemRequired | DisplayRequired) == 0)
            throw new InvalidOperationException("Windows rejected the keep-awake request.");
        try {
            ResetIdleTimer();
            Console.WriteLine("READY");
            Console.Out.Flush();
            // EOF releases the request even if the relay process crashes.
            Task<string> inputClosed = Task.Run(() => Console.In.ReadLine());
            while (!inputClosed.Wait(TimeSpan.FromSeconds(15))) {
                ResetIdleTimer();
            }
        } finally {
            SetThreadExecutionState(Continuous);
        }
    }
}
'@
[RelayPowerRequest]::Hold()

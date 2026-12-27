# Pomocnik wizualizatora: slucha wyjscia audio Windows (WASAPI loopback), liczy FFT
# i wysyla do moda same liczby (bas, 32 pasma, uderzenie) przez ws://127.0.0.1:47800. Nic nie zapisuje.
# Konczy sie sam po zamknieciu Spotify. Uwaga: ASCII bez polskich znakow (PowerShell 5.1).
param([switch]$Spotify)   # -Spotify: najpierw uruchom Spotify (tak robi skrot na pulpicie)
$ErrorActionPreference = 'Stop'
# --enable-smooth-scrolling: przewijanie kolkiem plynie zamiast skakac po 100 px
if ($Spotify) { Start-Process "$env:APPDATA\Spotify\Spotify.exe" -ArgumentList '--enable-smooth-scrolling','--enable-gpu-rasterization','--enable-zero-copy','--force_high_performance_gpu','--disable-crash-reporting','--disable-logging' }   # rysowanie na (mocniejszej) karcie graficznej, bez logow
Add-Type -ReferencedAssemblies System, System.Windows.Forms, System.Drawing -TypeDefinition @'
using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.Net;
using System.Net.Sockets;
using System.Runtime.InteropServices;
using System.Security.Cryptography;
using System.Text;
using System.Threading;

[StructLayout(LayoutKind.Sequential, Pack = 1)]
public struct WaveFormat { public short Tag; public short Channels; public int Rate; public int Bytes; public short Align; public short Bits; public short Extra; }

[ComImport, Guid("BCDE0395-E52F-467C-8E3D-C4579291692E")] class DeviceEnumeratorClass { }

[Guid("A95664D2-9614-4F35-A746-DE8DB63617E6"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
interface IMMDeviceEnumerator {
  [PreserveSig] int EnumAudioEndpoints(int flow, int mask, out IntPtr devices);
  [PreserveSig] int GetDefaultAudioEndpoint(int flow, int role, out IMMDevice device);
}
[Guid("D666063F-1587-4E43-81F1-B948E807363F"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
interface IMMDevice {
  [PreserveSig] int Activate(ref Guid iid, int ctx, IntPtr p, [MarshalAs(UnmanagedType.IUnknown)] out object o);
  [PreserveSig] int OpenPropertyStore(int access, out IntPtr store);
  [PreserveSig] int GetId([MarshalAs(UnmanagedType.LPWStr)] out string id);
}
[Guid("1CB9AD4C-DBFA-4c32-B178-C2F568A703B2"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
interface IAudioClient {
  [PreserveSig] int Initialize(int mode, int flags, long duration, long period, IntPtr format, IntPtr session);
  [PreserveSig] int GetBufferSize(out int frames);
  [PreserveSig] int GetStreamLatency(out long latency);
  [PreserveSig] int GetCurrentPadding(out int frames);
  [PreserveSig] int IsFormatSupported(int mode, IntPtr format, out IntPtr closest);
  [PreserveSig] int GetMixFormat(out IntPtr format);
  [PreserveSig] int GetDevicePeriod(out long def, out long min);
  [PreserveSig] int Start();
  [PreserveSig] int Stop();
  [PreserveSig] int Reset();
  [PreserveSig] int SetEventHandle(IntPtr handle);
  [PreserveSig] int GetService(ref Guid iid, [MarshalAs(UnmanagedType.IUnknown)] out object o);
}
[Guid("C8ADBD64-E71E-48a0-A4DE-185C395CD317"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
interface IAudioCaptureClient {
  [PreserveSig] int GetBuffer(out IntPtr data, out int frames, out int flags, out long pos, out long qpc);
  [PreserveSig] int ReleaseBuffer(int frames);
  [PreserveSig] int GetNextPacketSize(out int frames);
}

// wykrywanie bitu: dostaje po 10 ms probek, zna tempo i przewiduje kolejne uderzenia
public class Detector {
  public const int N = 2048, BANDS = 32, HIST = 800; // HIST = 8 s krokow po 10 ms
  readonly float[] ring = new float[N];
  readonly double[] bands = new double[BANDS], onset = new double[HIST], prev = new double[16];
  readonly double hz;
  int head, step;
  double peak = 1e-3, bassPeak = 1e-3, period, nextBeat, lastOnset = -100;
  public double Bpm { get { return period > 0 ? 6000 / period : 0; } }
  // ms do nastepnego przewidywanego uderzenia; 4 ms to zmierzone spoznienie analizy
  public double Next { get { if (period <= 0 || step - lastOnset > period * 4) return -1; double n = (nextBeat - step) * 10 - 4; while (n < 0) n += period * 10; return n; } }
  public double Period { get { return period * 10; } }
  public int Bass; public bool Kick; public int[] Spectrum = new int[BANDS];

  public Detector(int rate) { hz = (double)rate / N; }

  public void Add(float sample) { ring[head] = sample; head = (head + 1) % N; }

  public void Step() { // wolane co 10 ms dzwieku
    double[] re = new double[N], im = new double[N];
    for (int i = 0; i < N; i++) re[i] = ring[(head + i) % N] * (0.5 - 0.5 * Math.Cos(2 * Math.PI * i / (N - 1)));
    Fft(re, im);
    double[] mag = new double[N / 2];
    for (int i = 0; i < N / 2; i++) mag[i] = Math.Sqrt(re[i] * re[i] + im[i] * im[i]) / (N / 4);

    double top = 1e-4;
    for (int b = 0; b < BANDS; b++) {
      int lo = Math.Max(1, (int)(40 * Math.Pow(400, (double)b / BANDS) / hz));
      int hi = Math.Max(lo + 1, (int)(40 * Math.Pow(400, (double)(b + 1) / BANDS) / hz));
      double m = 0;
      for (int i = lo; i < hi && i < N / 2; i++) m = Math.Max(m, mag[i]);
      bands[b] = m * (1 + b * 0.12);
      top = Math.Max(top, bands[b]);
    }
    peak = Math.Max(top, peak * 0.998); // automatyczne wzmocnienie

    // narastanie w basie (kick / 808), w skali logarytmicznej, zeby glosnosc nie miala znaczenia
    int bassHi = Math.Min(15, Math.Max(3, (int)(160 / hz)));
    double bass = 0, flux = 0;
    for (int i = 1; i <= bassHi; i++) {
      bass += mag[i] * mag[i];
      double v = Math.Log(1 + 20 * mag[i] / peak);
      flux += Math.Max(0, v - prev[i]); prev[i] = v;
    }
    bass = Math.Sqrt(bass);
    bassPeak = Math.Max(bass, bassPeak * 0.998);
    bool quiet = top < 0.002;
    if (quiet) flux = 0;
    onset[step % HIST] = flux;

    double mean = 0, dev = 0;
    for (int i = 1; i <= 100; i++) mean += onset[(step - i + HIST) % HIST];
    mean /= 100;
    for (int i = 1; i <= 100; i++) { double d = onset[(step - i + HIST) % HIST] - mean; dev += d * d; }
    bool hit = !quiet && flux > mean + 1.8 * Math.Sqrt(dev / 100) && flux > 0.3 && step - lastOnset > 22;
    if (hit) lastOnset = step;

    if (step % 50 == 0 && step > 300) Tempo();
    Kick = false;
    if (period > 0 && !quiet) { // znamy tempo: uderzamy w siatce, a prawdziwe uderzenia koryguja faze
      if (hit) {
        double off = step - nextBeat;
        off -= period * Math.Round(off / period);
        if (Math.Abs(off) < period * 0.2) nextBeat += off * 0.5;
      }
      if (step >= nextBeat) { Kick = step - lastOnset < period * 4; while (nextBeat <= step) nextBeat += period; }
    } else Kick = hit;

    Bass = quiet ? 0 : (int)(100 * bass / bassPeak);
    for (int b = 0; b < BANDS; b++) Spectrum[b] = quiet ? 0 : (int)(100 * Math.Max(0, 1 + 20 * Math.Log10(bands[b] / peak + 1e-9) / 45));
    step++;
  }

  // tempo z autokorelacji ostatnich 8 s (70-180 BPM)
  void Tempo() {
    int n = Math.Min(step, HIST);
    double[] x = new double[n];
    double mean = 0;
    for (int i = 0; i < n; i++) { x[i] = onset[(step - n + 1 + i + HIST) % HIST]; mean += x[i]; }
    mean /= n;
    double zero = 1e-9;
    for (int i = 0; i < n; i++) { x[i] -= mean; zero += x[i] * x[i]; }
    double[] r = new double[90];
    int best = 0; double bestScore = 0;
    for (int lag = 32; lag < 89; lag++) {
      double sum = 0;
      for (int i = lag; i < n; i++) sum += x[i] * x[i - lag];
      r[lag] = sum / zero * n / (n - lag);
    }
    for (int lag = 33; lag < 87; lag++) {
      double w = Math.Exp(-0.5 * Math.Pow(Math.Log(lag / 48.0) / 0.55, 2)); // lekka preferencja ok. 125 BPM
      double score = (r[lag] + 0.5 * (r[lag - 1] + r[lag + 1])) * w;
      if (score > bestScore) { bestScore = score; best = lag; }
    }
    if (best == 0 || r[best] + Math.Max(r[best - 1], r[best + 1]) < 0.2) { period = 0; return; } // brak wyraznego rytmu
    double a = r[best - 1], b = r[best], c = r[best + 1], den = a - 2 * b + c;
    double found = best + (Math.Abs(den) > 1e-9 ? Math.Max(-0.5, Math.Min(0.5, 0.5 * (a - c) / den)) : 0);
    if (period <= 0 || Math.Abs(found - period) > period * 0.04) { period = found; nextBeat = lastOnset + found; while (nextBeat <= step) nextBeat += found; }
    else period = period * 0.8 + found * 0.2;
  }

  static void Fft(double[] re, double[] im) {
    int n = re.Length;
    for (int i = 1, j = 0; i < n; i++) {
      int bit = n >> 1;
      for (; (j & bit) != 0; bit >>= 1) j ^= bit;
      j ^= bit;
      if (i < j) { double t = re[i]; re[i] = re[j]; re[j] = t; t = im[i]; im[i] = im[j]; im[j] = t; }
    }
    for (int len = 2; len <= n; len <<= 1) {
      double a = -2 * Math.PI / len, wr = Math.Cos(a), wi = Math.Sin(a);
      for (int i = 0; i < n; i += len) {
        double cr = 1, ci = 0;
        for (int k = 0; k < len / 2; k++) {
          int x = i + k, y = x + len / 2;
          double vr = re[y] * cr - im[y] * ci, vi = re[y] * ci + im[y] * cr;
          re[y] = re[x] - vr; im[y] = im[x] - vi; re[x] += vr; im[x] += vi;
          double nr = cr * wr - ci * wi; ci = cr * wi + ci * wr; cr = nr;
        }
      }
    }
  }
}

public static class Beat {
  [DllImport("winmm.dll")] static extern int timeBeginPeriod(int ms); // zeby Sleep(5) trwal 5 ms, a nie 15
  static readonly List<NetworkStream> clients = new List<NetworkStream>();

  static void Check(int hr) { if (hr < 0) Marshal.ThrowExceptionForHR(hr); }

  public static void Run(int port) {
    TcpListener server = new TcpListener(IPAddress.Loopback, port);
    try { server.Start(); } catch (SocketException) { return; } // juz dziala
    Thread accept = new Thread(delegate() { while (true) { TcpClient c = server.AcceptTcpClient(); try { Handshake(c); } catch (Exception) { c.Close(); } } });
    accept.IsBackground = true; accept.Start();
    timeBeginPeriod(2);
    Stopwatch life = Stopwatch.StartNew();
    long seen = 0;
    while (true) {
      try { Capture(life, ref seen); return; }
      catch (Exception e) { Console.WriteLine(e.Message); Thread.Sleep(1000); } // np. zmiana urzadzenia
      if (!SpotifyAlive(life, ref seen)) return;
    }
  }

  static bool SpotifyAlive(Stopwatch life, ref long seen) {
    if (Process.GetProcessesByName("Spotify").Length > 0) seen = life.ElapsedMilliseconds;
    return life.ElapsedMilliseconds - seen < 30000;
  }

  // tylko strona Spotify moze sie podlaczyc
  static void Handshake(TcpClient c) {
    NetworkStream s = c.GetStream();
    s.ReadTimeout = 2000; s.WriteTimeout = 200;
    byte[] buf = new byte[4096]; int len = 0;
    string req = "";
    while (!req.Contains("\r\n\r\n") && len < buf.Length) {
      int got = s.Read(buf, len, buf.Length - len);
      if (got <= 0) break;
      len += got; req = Encoding.ASCII.GetString(buf, 0, len);
    }
    string key = null, origin = null;
    foreach (string line in req.Split('\n')) {
      int i = line.IndexOf(':'); if (i < 0) continue;
      string name = line.Substring(0, i).Trim().ToLowerInvariant(), value = line.Substring(i + 1).Trim();
      if (name == "sec-websocket-key") key = value;
      if (name == "origin") origin = value;
    }
    if (key == null || origin != "https://xpui.app.spotify.com") { c.Close(); return; }
    string accept = Convert.ToBase64String(SHA1.Create().ComputeHash(Encoding.ASCII.GetBytes(key + "258EAFA5-E914-47DA-95CA-C5AB0DC85B11")));
    byte[] res = Encoding.ASCII.GetBytes("HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: " + accept + "\r\n\r\n");
    s.Write(res, 0, res.Length);
    lock (clients) clients.Add(s);
  }

  // przegladarka przy rozlaczaniu przysyla ramke zamkniecia (0x88)
  static void Prune() {
    lock (clients) for (int i = clients.Count - 1; i >= 0; i--) {
      try {
        if (!clients[i].DataAvailable) continue;
        byte[] b = new byte[256];
        int got = clients[i].Read(b, 0, b.Length);
        if (got > 6 && (b[0] & 0x0F) == 1) { string msg = Text(b, got); if (msg.StartsWith("update")) Update(msg.Substring(6)); else if (msg.StartsWith("cover:")) Cover(msg.Substring(6)); }
        if (got > 0 && (b[0] & 0x0F) != 8) continue;
      } catch (Exception) { }
      clients[i].Close(); clients.RemoveAt(i);
    }
  }

  // krotka wiadomosc tekstowa od moda (ramki z przegladarki sa zamaskowane)
  static string Text(byte[] frame, int got) {
    int len = frame[1] & 0x7F;
    if (len > got - 6) return "";
    byte[] body = new byte[len];
    for (int i = 0; i < len; i++) body[i] = (byte)(frame[6 + i] ^ frame[2 + i % 4]);
    return Encoding.ASCII.GetString(body);
  }
  // "Zaktualizuj" w aplikacji: osobny proces, bo instalacja zamyka tego pomocnika. Adres paczki jest
  // wpisany w update.ps1, mod nie moze go podac.
  public static string Updater;
  static int updating;
  static void Update(string arg) {
    int volume; if (!int.TryParse(arg, out volume) || volume < 0 || volume > 100) volume = -1;
    if (Updater == null || Environment.TickCount - updating < 60000) return;
    updating = Environment.TickCount;
    ProcessStartInfo run = new ProcessStartInfo(Environment.SystemDirectory + "\\conhost.exe",
      "--headless powershell.exe -NoProfile -ExecutionPolicy Bypass -File \"" + Updater + "\" -Volume " + volume);
    run.UseShellExecute = false; run.CreateNoWindow = true;
    Process.Start(run);
  }

  static string coverUrl;
  static WebClient Jpeg() { WebClient web = new WebClient(); web.Headers["Accept"] = "image/jpeg"; return web; }
  public static void Cover(string url) {
    const string host = "https://i.scdn.co/image/"; // tylko obrazki Spotify
    if (url == coverUrl || !url.StartsWith(host) || !System.Text.RegularExpressions.Regex.IsMatch(url.Substring(host.Length), "^[0-9a-f]+$")) return;
    coverUrl = url;
    ThreadPool.QueueUserWorkItem(delegate {
      try {
        ServicePointManager.SecurityProtocol |= (SecurityProtocolType)3072; // TLS 1.2
        using (WebClient web = Jpeg())
        using (System.IO.MemoryStream data = new System.IO.MemoryStream(web.DownloadData(url)))
        using (System.Drawing.Image image = System.Drawing.Image.FromStream(data)) TrayCard.Art = new System.Drawing.Bitmap(image);
      } catch (Exception) { coverUrl = null; }
    });
  }

  static void Send(string text) {
    byte[] body = Encoding.ASCII.GetBytes(text); // zawsze < 65536
    List<byte> frame = new List<byte>(); frame.Add(0x81);
    if (body.Length < 126) frame.Add((byte)body.Length);
    else { frame.Add(126); frame.Add((byte)(body.Length >> 8)); frame.Add((byte)body.Length); }
    frame.AddRange(body);
    byte[] data = frame.ToArray();
    lock (clients) for (int i = clients.Count - 1; i >= 0; i--) {
      try { clients[i].Write(data, 0, data.Length); }
      catch (Exception) { clients[i].Close(); clients.RemoveAt(i); }
    }
  }

  static string DefaultId(IMMDeviceEnumerator en, out IMMDevice dev) {
    Check(en.GetDefaultAudioEndpoint(0, 0, out dev));
    string id; Check(dev.GetId(out id)); return id;
  }

  static void Capture(Stopwatch life, ref long seen) {
    IMMDeviceEnumerator en = (IMMDeviceEnumerator)new DeviceEnumeratorClass();
    IMMDevice dev; string id = DefaultId(en, out dev);
    Guid iidClient = typeof(IAudioClient).GUID, iidCapture = typeof(IAudioCaptureClient).GUID;
    object o; Check(dev.Activate(ref iidClient, 23, IntPtr.Zero, out o));
    IAudioClient client = (IAudioClient)o;
    IntPtr fmtPtr; Check(client.GetMixFormat(out fmtPtr));
    WaveFormat f = (WaveFormat)Marshal.PtrToStructure(fmtPtr, typeof(WaveFormat));
    if (f.Bits != 32) throw new Exception("nieobslugiwany format " + f.Bits);
    Check(client.Initialize(0, 0x00020000, 2000000, 0, fmtPtr, IntPtr.Zero)); // shared + loopback
    Check(client.GetService(ref iidCapture, out o));
    IAudioCaptureClient cap = (IAudioCaptureClient)o;
    Check(client.Start());

    float[] chunk = new float[0];
    Detector det = new Detector(f.Rate);
    int hop = f.Rate / 100, filled = 0;
    bool kick = false;
    long lastData = 0, lastSend = 0, lastCheck = 0, stepAt = 0;
    try {
      while (true) {
        Thread.Sleep(5);
        long now = life.ElapsedMilliseconds;
        int size; Check(cap.GetNextPacketSize(out size));
        while (size > 0) {
          IntPtr data; int frames, flags; long pos, qpc;
          Check(cap.GetBuffer(out data, out frames, out flags, out pos, out qpc));
          int count = frames * f.Channels;
          if (chunk.Length < count) chunk = new float[count];
          if ((flags & 2) != 0) Array.Clear(chunk, 0, count); else Marshal.Copy(data, chunk, 0, count);
          for (int i = 0; i < frames; i++) {
            float sum = 0;
            for (int c = 0; c < f.Channels; c++) sum += chunk[i * f.Channels + c];
            det.Add(sum / f.Channels);
            if (++filled >= hop) { filled = 0; if (clients.Count > 0) { det.Step(); kick |= det.Kick; stepAt = now; } }
          }
          Check(cap.ReleaseBuffer(frames));
          Check(cap.GetNextPacketSize(out size));
          lastData = now;
        }
        // cisza: loopback nie przysyla pakietow, wiec sami dokladamy zera
        if (now - lastData > 100) { for (int i = 0; i < hop; i++) det.Add(0); det.Step(); Thread.Sleep(5); }

        if (now - lastCheck > 2000) {
          lastCheck = now;
          if (!SpotifyAlive(life, ref seen)) return;
          IMMDevice other; if (DefaultId(en, out other) != id) throw new Exception("nowe urzadzenie audio");
        }
        Prune();
        if (clients.Count == 0) { Thread.Sleep(100); continue; } // nikt nie slucha: nie liczymy
        if (now - lastSend < 15) continue;
        lastSend = now;
        double next = det.Next < 0 ? -1 : Math.Max(0, det.Next - (life.ElapsedMilliseconds - stepAt));
        StringBuilder sb = new StringBuilder("{\"b\":");
        sb.Append(det.Bass).Append(",\"k\":").Append(kick ? 1 : 0).Append(",\"bpm\":").Append((int)det.Bpm).Append(",\"n\":").Append((int)next).Append(",\"p\":").Append((int)det.Period).Append(",\"s\":[");
        for (int b = 0; b < Detector.BANDS; b++) { if (b > 0) sb.Append(','); sb.Append(det.Spectrum[b]); }
        kick = false;
        Send(sb.Append("]}").ToString());
      }
    } finally { client.Stop(); Marshal.FreeCoTaskMem(fmtPtr); }
  }
}
// Ikona Claudify zamiast zielonej: na pasku zadan (okno) i przy zegarze (ikone Spotify chowamy, dajemy wlasna). Plikow Spotify nie ruszamy
// (maja podpis), wiec podmieniamy ikony dzialajacego programu i powtarzamy, gdyby Spotify je przywrocil.
// panel przy zegarze: mini odtwarzacz rysowany w calosci samemu (tytul bierze z nazwy okna Spotify)
class TrayCard : System.Windows.Forms.Control {
  readonly float k; readonly System.Drawing.Image logo;
  int hot = -1; string title = "", artist = ""; bool playing;
  public static volatile System.Drawing.Bitmap Art;
  public TrayCard(float scale, string ico) {
    k = scale; DoubleBuffered = true;
    Size = new System.Drawing.Size(S(276), S(228)); Margin = System.Windows.Forms.Padding.Empty;
    logo = Picture(ico);
  }
  static System.Drawing.Image Picture(string ico) {
    byte[] data = System.IO.File.ReadAllBytes(ico);
    int best = -1, size = 0;
    for (int i = 0; i < BitConverter.ToUInt16(data, 4); i++) {
      int entry = 6 + i * 16, offset = BitConverter.ToInt32(data, entry + 12), width = data[entry] == 0 ? 256 : data[entry];
      if (data[offset] == 0x89 && width > size) { best = entry; size = width; }
    }
    if (best < 0) using (System.Drawing.Icon small = new System.Drawing.Icon(ico, 48, 48)) return small.ToBitmap();
    return System.Drawing.Image.FromStream(new System.IO.MemoryStream(data, BitConverter.ToInt32(data, best + 12), BitConverter.ToInt32(data, best + 8)));
  }
  int S(float v) { return (int)Math.Round(v * k); }
  static System.Drawing.Color C(int rgb) { return System.Drawing.Color.FromArgb(255, System.Drawing.Color.FromArgb(rgb)); }
  public void Now(string window) { // "Wykonawca - Utwor" gdy gra, "Spotify ..." na pauzie
    playing = !string.IsNullOrEmpty(window) && !window.StartsWith("Spotify");
    if (playing) { int cut = window.IndexOf(" - "); artist = cut > 0 ? window.Substring(0, cut) : ""; title = cut > 0 ? window.Substring(cut + 3) : window; }
    else if (title == "") { title = "Claudify"; artist = "Nic teraz nie gra"; }
    Invalidate();
  }
  // 0 poprzedni, 1 odtworz/pauza, 2 nastepny, 3 otworz, 4 zamknij
  System.Drawing.Rectangle Area(int i) {
    if (i == 0) return new System.Drawing.Rectangle(S(58), S(84), S(40), S(40));
    if (i == 1) return new System.Drawing.Rectangle(S(112), S(78), S(52), S(52));
    if (i == 2) return new System.Drawing.Rectangle(S(178), S(84), S(40), S(40));
    return new System.Drawing.Rectangle(S(8), S(i == 3 ? 149 : 187), S(260), S(34));
  }
  internal static System.Drawing.Drawing2D.GraphicsPath Round(System.Drawing.Rectangle r, int d) {
    System.Drawing.Drawing2D.GraphicsPath p = new System.Drawing.Drawing2D.GraphicsPath();
    p.AddArc(r.X, r.Y, d, d, 180, 90); p.AddArc(r.Right - d, r.Y, d, d, 270, 90);
    p.AddArc(r.Right - d, r.Bottom - d, d, d, 0, 90); p.AddArc(r.X, r.Bottom - d, d, d, 90, 90); p.CloseFigure();
    return p;
  }
  void Write(System.Drawing.Graphics g, string text, string face, float pt, int color, System.Drawing.RectangleF box, bool center) {
    System.Windows.Forms.TextFormatFlags flags = System.Windows.Forms.TextFormatFlags.SingleLine | System.Windows.Forms.TextFormatFlags.NoPrefix |
      System.Windows.Forms.TextFormatFlags.VerticalCenter | System.Windows.Forms.TextFormatFlags.EndEllipsis | System.Windows.Forms.TextFormatFlags.NoPadding |
      (center ? System.Windows.Forms.TextFormatFlags.HorizontalCenter : System.Windows.Forms.TextFormatFlags.Left);
    using (System.Drawing.Font f = new System.Drawing.Font(face, pt))
      System.Windows.Forms.TextRenderer.DrawText(g, text, f, System.Drawing.Rectangle.Round(box), C(color), flags);
  }
  protected override void OnPaint(System.Windows.Forms.PaintEventArgs e) {
    System.Drawing.Graphics g = e.Graphics;
    g.Clear(C(0x131d39)); // tlo przed wygladzaniem: inaczej na krawedziach przebija jasne tlo kontrolki
    g.PixelOffsetMode = System.Drawing.Drawing2D.PixelOffsetMode.Half;
    g.SmoothingMode = System.Drawing.Drawing2D.SmoothingMode.AntiAlias;
    g.InterpolationMode = System.Drawing.Drawing2D.InterpolationMode.HighQualityBicubic;
    using (System.Drawing.Drawing2D.LinearGradientBrush back = new System.Drawing.Drawing2D.LinearGradientBrush(ClientRectangle, C(0x1a2850), C(0x090d1a), 70f)) g.FillRectangle(back, ClientRectangle);
    System.Drawing.Rectangle frame = new System.Drawing.Rectangle(S(16), S(14), S(48), S(48));
    using (System.Drawing.Bitmap small = new System.Drawing.Bitmap(Art ?? (System.Drawing.Image)logo, frame.Size))
    using (System.Drawing.TextureBrush art = new System.Drawing.TextureBrush(small, System.Drawing.Drawing2D.WrapMode.Clamp))
    using (System.Drawing.Drawing2D.GraphicsPath path = Round(frame, S(14))) { art.TranslateTransform(frame.X, frame.Y); g.FillPath(art, path); }
    Write(g, title, "Segoe UI Variable Display Semib", 11.5f, 0xf2f5ff, new System.Drawing.RectangleF(S(76), S(17), S(184), S(23)), false);
    Write(g, artist, "Segoe UI Variable Text", 9f, 0x93a2c8, new System.Drawing.RectangleF(S(76), S(39), S(184), S(20)), false);
    string[] glyph = { "\uE892", playing ? "\uE769" : "\uE768", "\uE893" };
    for (int i = 0; i < 3; i++) {
      System.Drawing.Rectangle r = Area(i);
      if (i == 1) {
        using (System.Drawing.Drawing2D.LinearGradientBrush fill = new System.Drawing.Drawing2D.LinearGradientBrush(r, C(hot == 1 ? 0x9cc0ff : 0x7fa8ff), C(hot == 1 ? 0x5a7cf5 : 0x3f5fe0), 60f)) g.FillEllipse(fill, r);
      } else if (hot == i) {
        using (System.Drawing.SolidBrush fill = new System.Drawing.SolidBrush(C(0x2b3c6e))) g.FillEllipse(fill, r);
      }
      Write(g, glyph[i], "Segoe MDL2 Assets", i == 1 ? 14f : 11f, 0xffffff, new System.Drawing.RectangleF(r.X, r.Y + S(1), r.Width, r.Height), true);
    }
    using (System.Drawing.Pen line = new System.Drawing.Pen(C(0x26345c))) g.DrawLine(line, S(18), S(141), S(258), S(141));
    string[] icons = { "\uE8A7", "\uE7E8" }, names = { "Otw\u00F3rz Claudify", "Zamknij" };
    for (int i = 0; i < 2; i++) {
      System.Drawing.Rectangle r = Area(3 + i);
      if (hot == 3 + i)
        using (System.Drawing.Drawing2D.GraphicsPath p = Round(r, S(16)))
        using (System.Drawing.SolidBrush fill = new System.Drawing.SolidBrush(C(i == 1 ? 0x4a2036 : 0x25355f))) g.FillPath(fill, p);
      int color = i == 1 && hot == 4 ? 0xff9bb0 : 0xdbe3fa;
      Write(g, icons[i], "Segoe MDL2 Assets", 10f, color, new System.Drawing.RectangleF(r.X + S(8), r.Y + S(1), S(28), r.Height), true);
      Write(g, names[i], "Segoe UI Variable Text", 10f, color, new System.Drawing.RectangleF(r.X + S(42), r.Y, r.Width - S(50), r.Height), false);
    }
  }
  int Hit(System.Drawing.Point p) { for (int i = 0; i < 5; i++) if (Area(i).Contains(p)) return i; return -1; }
  public void Point(int i) { if (i == hot) return; hot = i; Cursor = i < 0 ? System.Windows.Forms.Cursors.Default : System.Windows.Forms.Cursors.Hand; Invalidate(); }
  protected override void OnMouseMove(System.Windows.Forms.MouseEventArgs e) { Point(Hit(e.Location)); }
  protected override void OnMouseLeave(EventArgs e) { Point(-1); }
  protected override void OnMouseUp(System.Windows.Forms.MouseEventArgs e) {
    int i = Hit(e.Location);
    if (i == 0) Brand.Media(12); else if (i == 2) Brand.Media(11);
    else if (i == 1) { Brand.Media(14); playing = !playing; Invalidate(); }
    else if (i == 3 || i == 4) { FindForm().Hide(); if (i == 3) Brand.Open(); else Brand.Quit(); }
  }
}
class TrayWindow : System.Windows.Forms.Form {
  [DllImport("dwmapi.dll")] static extern int DwmSetWindowAttribute(IntPtr h, int attr, ref int value, int size);
  [DllImport("user32.dll")] static extern bool SetForegroundWindow(IntPtr h);
  public readonly TrayCard Card;
  readonly System.Windows.Forms.Timer refresh = new System.Windows.Forms.Timer();
  readonly Func<string> song;
  public TrayWindow(string ico, Func<string> now) {
    song = now;
    float scale; using (System.Drawing.Graphics g = System.Drawing.Graphics.FromHwnd(IntPtr.Zero)) scale = g.DpiX / 96f;
    AutoScaleMode = System.Windows.Forms.AutoScaleMode.None;
    FormBorderStyle = System.Windows.Forms.FormBorderStyle.None; ShowInTaskbar = false; TopMost = true;
    StartPosition = System.Windows.Forms.FormStartPosition.Manual;
    Card = new TrayCard(scale, ico); ClientSize = Card.Size; Controls.Add(Card);
    refresh.Interval = 75; refresh.Tick += delegate { Watch(); };
  }
  protected override System.Windows.Forms.CreateParams CreateParams {
    get { System.Windows.Forms.CreateParams p = base.CreateParams; p.ExStyle |= 0x80; return p; } // bez wpisu w Alt+Tab
  }
  protected override void OnHandleCreated(EventArgs e) {
    base.OnHandleCreated(e);
    int round = 2, none = -2; // zaokraglone rogi bez systemowej obwodki (Windows 11)
    DwmSetWindowAttribute(Handle, 33, ref round, 4); DwmSetWindowAttribute(Handle, 34, ref none, 4);
  }
  [DllImport("user32.dll")] static extern short GetAsyncKeyState(int key);
  bool entered; int outside, ticks;
  // znika po kliknieciu obok, po zjechaniu kursorem z okna, a nietkniete po 6 s
  void Watch() {
    if (++ticks % 4 == 0) Card.Now(song());
    bool over = Bounds.Contains(System.Windows.Forms.Cursor.Position);
    if (over) { entered = true; outside = 0; return; }
    outside++;
    bool click = ((GetAsyncKeyState(1) | GetAsyncKeyState(2)) & 0x8000) != 0;
    if (click || (entered && outside >= 5) || outside >= 80) Shut();
  }
  void Shut() { refresh.Stop(); Hide(); }
  public void Popup() {
    entered = false; outside = 0; ticks = 0;
    System.Drawing.Point mouse = System.Windows.Forms.Cursor.Position;
    System.Drawing.Rectangle area = System.Windows.Forms.Screen.FromPoint(mouse).WorkingArea;
    Location = new System.Drawing.Point(Math.Max(area.Left + 8, Math.Min(mouse.X - Width / 2, area.Right - Width - 8)), area.Bottom - Height - 8);
    Card.Point(-1); Card.Now(song()); refresh.Start();
    Show(); SetForegroundWindow(Handle); Activate();
  }
  protected override void OnDeactivate(EventArgs e) { base.OnDeactivate(e); Shut(); }
}
public static class Brand {
  [StructLayout(LayoutKind.Sequential)] struct Key { public Guid Format; public int Id; }
  [StructLayout(LayoutKind.Sequential)] struct Value { public short Type; public short A, B, C; public IntPtr Text; public IntPtr More; }
  [ComImport, Guid("886D8EEB-8CF2-4446-8D02-CDBA1DBDCF99"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
  interface IPropertyStore {
    void GetCount(out int count); void GetAt(int i, out Key key);
    void GetValue(ref Key key, out Value value); void SetValue(ref Key key, ref Value value); void Commit();
  }
  [DllImport("shell32.dll")] static extern int SHGetPropertyStoreForWindow(IntPtr h, ref Guid iid, out IPropertyStore store);
  [DllImport("ole32.dll")] static extern int PropVariantClear(ref Value value);
  const string AppId = "Claudify.Spotify";
  static string icon, command;

  static Key AppKey(int id) { Key k = new Key(); k.Format = new Guid("9F4C2855-9F79-4B39-A8D0-E1D42DE1D5F3"); k.Id = id; return k; }
  static void Put(IPropertyStore store, int id, string text) {
    Key k = AppKey(id); Value v = new Value(); v.Type = 31; v.Text = Marshal.StringToCoTaskMemUni(text); // VT_LPWSTR
    store.SetValue(ref k, ref v); PropVariantClear(ref v);
  }
  // nazwa i ikona na pasku zadan; RelaunchCommand: przypiecie ikony tez uruchamia Claudify
  static void Identify(IntPtr h) {
    Guid iid = typeof(IPropertyStore).GUID; IPropertyStore store;
    if (SHGetPropertyStoreForWindow(h, ref iid, out store) != 0) return;
    try {
      Key k = AppKey(5); Value now; store.GetValue(ref k, out now);
      bool done = now.Type == 31 && Marshal.PtrToStringUni(now.Text) == AppId; PropVariantClear(ref now);
      if (done) return;
      Put(store, 2, command); Put(store, 4, "Claudify"); Put(store, 3, icon + ",0"); Put(store, 5, AppId); store.Commit();
    } finally { Marshal.ReleaseComObject(store); }
  }

  delegate bool EnumProc(IntPtr h, IntPtr l);
  [StructLayout(LayoutKind.Sequential, CharSet = CharSet.Unicode)]
  struct NotifyData {
    public int Size; public IntPtr Wnd; public int Id; public int Flags; public int Message; public IntPtr Icon;
    [MarshalAs(UnmanagedType.ByValTStr, SizeConst = 128)] public string Tip;
    public int State; public int StateMask;
    [MarshalAs(UnmanagedType.ByValTStr, SizeConst = 256)] public string Info;
    public int Version;
    [MarshalAs(UnmanagedType.ByValTStr, SizeConst = 64)] public string InfoTitle;
    public int InfoFlags; public Guid Item; public IntPtr Balloon;
  }
  [DllImport("shell32.dll", CharSet = CharSet.Unicode)] static extern bool Shell_NotifyIconW(int msg, ref NotifyData data);
  [DllImport("user32.dll", CharSet = CharSet.Unicode)] static extern IntPtr LoadImageW(IntPtr inst, string name, int type, int cx, int cy, int flags);
  [DllImport("user32.dll", CharSet = CharSet.Unicode)] static extern IntPtr FindWindowExW(IntPtr parent, IntPtr after, string cls, string title);
  [DllImport("user32.dll", CharSet = CharSet.Unicode)] static extern int GetClassNameW(IntPtr h, StringBuilder s, int n);
  [DllImport("user32.dll")] static extern bool EnumWindows(EnumProc p, IntPtr l);
  [DllImport("user32.dll")] static extern int GetWindowThreadProcessId(IntPtr h, out int pid);
  [DllImport("user32.dll")] static extern IntPtr SendMessageTimeoutW(IntPtr h, int msg, IntPtr w, IntPtr l, int flags, int ms, out IntPtr res);
  [DllImport("user32.dll")] static extern int GetSystemMetrics(int i);

  // Spotify wstawia swoja ikone przy kazdym najechaniu, wiec podmiana migala: chowamy ja na stale
  // (stanu "ukryta" Spotify nie zmienia) i pokazujemy wlasna z prostym menu.
  [DllImport("user32.dll")] static extern bool SetProcessDPIAware();
  [DllImport("user32.dll")] static extern bool PostMessageW(IntPtr h, int msg, IntPtr w, IntPtr l);
  static volatile bool gone; // ikona Spotify schowana

  static Process Window() {
    foreach (Process p in Process.GetProcessesByName("Spotify")) if (p.MainWindowHandle != IntPtr.Zero) return p;
    return null;
  }
  internal static void Open() { Process.Start(Environment.GetFolderPath(Environment.SpecialFolder.ApplicationData) + "\\Spotify\\Spotify.exe"); }
  internal static void Media(int cmd) { // WM_APPCOMMAND tylko do Spotify, nie do innych odtwarzaczy
    Process p = Window();
    if (p != null) PostMessageW(p.MainWindowHandle, 0x319, p.MainWindowHandle, new IntPtr(cmd << 16));
  }
  internal static void Quit() { foreach (Process p in Process.GetProcessesByName("Spotify")) { try { p.Kill(); } catch (Exception) { } } }

  static void OwnIcon(string ico) {
    System.Windows.Forms.NotifyIcon own = new System.Windows.Forms.NotifyIcon();
    own.Icon = new System.Drawing.Icon(ico, System.Windows.Forms.SystemInformation.SmallIconSize);
    own.Text = "Claudify";
    TrayWindow window = new TrayWindow(ico, delegate { Process p = Window(); return p == null ? "" : p.MainWindowTitle; });
    own.MouseUp += delegate(object o, System.Windows.Forms.MouseEventArgs e) { if (e.Button == System.Windows.Forms.MouseButtons.Right) window.Popup(); };
    own.MouseClick += delegate(object o, System.Windows.Forms.MouseEventArgs e) { if (e.Button == System.Windows.Forms.MouseButtons.Left) Open(); };
    System.Windows.Forms.Timer timer = new System.Windows.Forms.Timer();
    timer.Interval = 500;
    timer.Tick += delegate {
      bool alive = Process.GetProcessesByName("Spotify").Length > 0;
      if (!alive) gone = false;
      own.Visible = alive && gone;
    };
    timer.Start();
    System.Windows.Forms.Application.Run();
  }

  public static void Start(string ico, string launch) {
    icon = ico; command = launch;
    SetProcessDPIAware();
    Thread menuThread = new Thread(delegate() { OwnIcon(ico); });
    menuThread.SetApartmentState(ApartmentState.STA); menuThread.IsBackground = true; menuThread.Start();
    Thread t = new Thread(delegate() {
      IntPtr big = LoadImageW(IntPtr.Zero, ico, 1, 48, 48, 0x10);
      IntPtr small = LoadImageW(IntPtr.Zero, ico, 1, GetSystemMetrics(49), GetSystemMetrics(50), 0x10);
      if (big == IntPtr.Zero || small == IntPtr.Zero) return;
      while (true) { try { Apply(big, small); } catch (Exception) { } Thread.Sleep(700); }
    });
    t.IsBackground = true; t.Start();
  }

  static void Apply(IntPtr big, IntPtr small) {
    HashSet<int> pids = new HashSet<int>();
    foreach (Process p in Process.GetProcessesByName("Spotify")) { pids.Add(p.Id); p.Dispose(); }
    if (pids.Count == 0) return;
    List<IntPtr> windows = new List<IntPtr>();
    EnumWindows(delegate(IntPtr h, IntPtr l) { int pid; GetWindowThreadProcessId(h, out pid); if (pids.Contains(pid)) windows.Add(h); return true; }, IntPtr.Zero);
    // ikona przy zegarze czesto nalezy do ukrytego okna "message-only", ktorego EnumWindows nie widzi
    IntPtr hidden = IntPtr.Zero;
    while ((hidden = FindWindowExW(new IntPtr(-3), hidden, null, null)) != IntPtr.Zero) {
      int pid; GetWindowThreadProcessId(hidden, out pid); if (pids.Contains(pid)) windows.Add(hidden);
    }
    foreach (IntPtr h in windows) {
      StringBuilder cls = new StringBuilder(64); GetClassNameW(h, cls, 64);
      IntPtr res;
      if (cls.ToString() == "Chrome_WidgetWin_1") {
        Identify(h);
        SendMessageTimeoutW(h, 0x80, new IntPtr(1), big, 2, 200, out res);
        SendMessageTimeoutW(h, 0x80, IntPtr.Zero, small, 2, 200, out res);
      }
      NotifyData d = new NotifyData();
      d.Size = Marshal.SizeOf(typeof(NotifyData)); d.Wnd = h; d.Id = 0; d.Flags = 8; d.State = 1; d.StateMask = 1; // NIF_STATE: NIS_HIDDEN
      if (Shell_NotifyIconW(1, ref d)) gone = true; // NIM_MODIFY: udaje sie tylko dla okna, ktore ma ikone
    }
  }
}
'@
[Brand]::Start("$PSScriptRoot\claudify.ico", "`"$env:SystemRoot\System32\conhost.exe`" --headless `"$PSHOME\powershell.exe`" -NoProfile -WindowStyle Hidden -ExecutionPolicy Bypass -File `"$PSCommandPath`" -Spotify")
[Beat]::Updater = "$PSScriptRoot\update.ps1"
[Beat]::Run(47800)

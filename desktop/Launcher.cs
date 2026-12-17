// Windows x64 · .NET Framework 4.8 · Edge WebView2 Evergreen.
// The only document served is a resource in this executable. No localhost server.
using System;
using System.Drawing;
using System.IO;
using System.Reflection;
using System.Runtime.CompilerServices;
using System.Runtime.InteropServices;
using System.Security.Cryptography;
using System.Text;
using System.Threading.Tasks;
using System.Windows.Forms;
using Microsoft.Web.WebView2.Core;
using Microsoft.Web.WebView2.WinForms;

[assembly: AssemblyTitle("VNBot · Mộ Trăng")]
[assembly: AssemblyDescription("Kỷ Nguyên Tàn Nguyệt")]
[assembly: AssemblyProduct("VNBot · Mộ Trăng")]
[assembly: AssemblyVersion("1.0.0.0")]

internal static class Boot
{
    internal const string Title = "Mộ Trăng  ·  Kỷ Nguyên Tàn Nguyệt";
    internal static bool Smoke;
    internal static int Result = 1;
    internal static string BaseDir;
    internal static string SmokeReport;
    private static string nativeDir;

    [DllImport("user32.dll")]
    private static extern bool SetProcessDpiAwarenessContext(IntPtr context);

    internal static byte[] Resource(string key)
    {
        using (Stream input = typeof(Boot).Assembly.GetManifestResourceStream(key))
        {
            if (input == null) throw new InvalidDataException(key);
            using (var bytes = new MemoryStream())
            {
                input.CopyTo(bytes);
                return bytes.ToArray();
            }
        }
    }

    private static string Hash(byte[] data)
    {
        using (var sha = SHA256.Create()) return BitConverter.ToString(sha.ComputeHash(data)).Replace("-", "");
    }

    // Keep Microsoft's three unmodified, signed redistributables together
    // outside the game directory. Verify each before giving it to the loader.
    private static void PrepareSdk()
    {
        nativeDir = Path.Combine(BaseDir, "Loader", Hash(Resource("WebView2Loader.dll")).Substring(0, 20));
        Directory.CreateDirectory(nativeDir);
        foreach (string name in new [] { "WebView2Loader.dll", "Microsoft.Web.WebView2.Core.dll", "Microsoft.Web.WebView2.WinForms.dll" })
        {
            string file = Path.Combine(nativeDir, name);
            byte[] original = Resource(name);
            if (!File.Exists(file))
            {
                string tmp = file + "." + Guid.NewGuid().ToString("N");
                File.WriteAllBytes(tmp, original);
                try { File.Move(tmp, file); }
                catch (IOException) { if (!File.Exists(file)) throw; }
                finally { if (File.Exists(tmp)) File.Delete(tmp); }
            }
            if (Hash(File.ReadAllBytes(file)) != Hash(original))
                throw new InvalidDataException("Thư viện không khớp. Đóng game và đổi tên thư mục: " + nativeDir);
            if (name != "WebView2Loader.dll") Assembly.LoadFrom(file);
        }
        AppDomain.CurrentDomain.AssemblyResolve += (sender, args) => {
            string name = new AssemblyName(args.Name).Name;
            if (name != "Microsoft.Web.WebView2.Core" && name != "Microsoft.Web.WebView2.WinForms") return null;
            return Assembly.LoadFrom(Path.Combine(nativeDir, name + ".dll"));
        };
    }

    internal static void Report(string message)
    {
        if (Smoke) File.AppendAllText(SmokeReport, message + Environment.NewLine, Encoding.UTF8);
    }

    internal static void Fail(Exception error)
    {
        Result = 1;
        if (Smoke) Report(error.ToString());
        else MessageBox.Show("Không mở được Mộ Trăng. Kiểm tra Microsoft Edge WebView2 Runtime hoặc mở bản HTML offline.\n\n" +
            error.GetBaseException().Message, Title, MessageBoxButtons.OK, MessageBoxIcon.Error);
    }

    // Resolve WinForms/WebView2 only after the embedded SDK has been verified.
    [MethodImpl(MethodImplOptions.NoInlining)]
    private static void Run(bool cpu)
    {
        CoreWebView2Environment.SetLoaderDllFolderPath(nativeDir);
        using (var form = new GameWindow(cpu)) Application.Run(form);
    }

    [STAThread]
    private static int Main(string[] args)
    {
        Smoke = Array.IndexOf(args, "--smoke") >= 0;
        SmokeReport = Path.Combine(Path.GetTempPath(), "VNBot-Mo-Trang-smoke.log");
        BaseDir = Smoke ? Path.Combine(Path.GetTempPath(), "VNBot-test-" + Guid.NewGuid().ToString("N"))
            : Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData), "VNBot", "MoTrang");
        try
        {
            if (Smoke) File.WriteAllText(SmokeReport, "Starting isolated WebView2 check\n", Encoding.UTF8);
            try { SetProcessDpiAwarenessContext(new IntPtr(-4)); }
            catch (EntryPointNotFoundException) { /* Windows 10 pre-1703 */ }
            Application.EnableVisualStyles();
            Application.SetCompatibleTextRenderingDefault(false);
            PrepareSdk();
            Run(Smoke || Array.IndexOf(args, "--cpu") >= 0);
        }
        catch (Exception ex) { Fail(ex); }
        return Result;
    }
}

internal sealed class GameWindow : Form
{
    private readonly WebView2 view = new WebView2();
    private readonly string page;
    private readonly byte[] html = Boot.Resource("Mo-Trang.html");
    private bool finished;
    private const string Headers = "Content-Type: text/html; charset=utf-8\r\n" +
        "Cache-Control: no-store\r\nX-Content-Type-Options: nosniff\r\n" +
        "Content-Security-Policy: default-src 'none'; script-src 'unsafe-inline' blob:; " +
        "style-src 'unsafe-inline'; img-src data: blob:; font-src data:; media-src data: blob:; " +
        "connect-src 'none'; frame-src 'none'; base-uri 'none'; form-action 'none'";

    internal GameWindow(bool cpu)
    {
        page = "https://mo-trang.invalid/index.html" + (cpu ? "?cpu" : "");
        Text = Boot.Title;
        Icon = Icon.ExtractAssociatedIcon(Application.ExecutablePath);
        BackColor = Color.FromArgb(9, 21, 25);
        StartPosition = FormStartPosition.CenterScreen;
        var area = Screen.PrimaryScreen.WorkingArea;
        ClientSize = Boot.Smoke ? new Size(960, 540)
            : new Size(Math.Min(1440, area.Width - 40), Math.Min(900, area.Height - 96));
        MinimumSize = new Size(800, 500);
        view.Dock = DockStyle.Fill;
        view.DefaultBackgroundColor = BackColor;
        Controls.Add(view);
        Shown += StartGame;
    }

    private void Stop(Exception ex)
    {
        if (finished || IsDisposed) return;
        finished = true;
        // Do not start another message loop or dispose WebView2 inside its callback.
        BeginInvoke(new Action(() => {
            if (ex != null) Boot.Fail(ex); else Boot.Result = 0;
            Close();
        }));
    }

    private async void StartGame(object sender, EventArgs args)
    {
        try
        {
            var env = await CoreWebView2Environment.CreateAsync(null, Path.Combine(Boot.BaseDir, "Profile"), null);
            Boot.Report("Runtime: " + env.BrowserVersionString);
            await view.EnsureCoreWebView2Async(env);
            var core = view.CoreWebView2;
            var settings = core.Settings;
            settings.AreHostObjectsAllowed = false;
            settings.IsWebMessageEnabled = false;
            settings.AreDefaultContextMenusEnabled = false;
            settings.AreDevToolsEnabled = false;
            settings.IsZoomControlEnabled = false;
            settings.AreBrowserAcceleratorKeysEnabled = false;
            core.NewWindowRequested += (s, e) => { e.Handled = true; };
            core.PermissionRequested += (s, e) => { e.State = CoreWebView2PermissionState.Deny; };
            core.NavigationStarting += (s, e) => { e.Cancel = e.Uri != page; };
            core.ProcessFailed += (s, e) => {
                if (e.ProcessFailedKind == CoreWebView2ProcessFailedKind.BrowserProcessExited ||
                    e.ProcessFailedKind == CoreWebView2ProcessFailedKind.RenderProcessExited)
                    Stop(new InvalidOperationException(e.ProcessFailedKind.ToString()));
            };
            foreach (string pattern in new [] { "https://*", "http://*" })
                core.AddWebResourceRequestedFilter(pattern, CoreWebView2WebResourceContext.All, CoreWebView2WebResourceRequestSourceKinds.All);
            core.WebResourceRequested += (s, e) => {
                bool ok = e.Request.Uri == page && e.Request.Method == "GET" &&
                    e.ResourceContext == CoreWebView2WebResourceContext.Document;
                e.Response = ok ? env.CreateWebResourceResponse(new MemoryStream(html, false), 200, "OK", Headers)
                    : env.CreateWebResourceResponse(null, 403, "Forbidden", "");
            };
            core.NavigationCompleted += async (s, e) => {
                if (!e.IsSuccess) { Stop(new InvalidOperationException(e.WebErrorStatus.ToString())); return; }
                if (!Boot.Smoke) { Boot.Result = 0; view.Focus(); return; }
                try { await Verify(core); }
                catch (Exception ex) { Stop(ex); }
            };
            core.Navigate(page);
        }
        catch (Exception ex) { Stop(ex); }
    }

    private async Task Verify(CoreWebView2 core)
    {
        if (typeof(Boot).Assembly.GetManifestResourceInfo("smoke-late.json") != null)
        {
            var data = Convert.ToBase64String(Boot.Resource("smoke-late.json"));
            await core.ExecuteScriptAsync("window.__moonLateFixture=Uint8Array.from(atob('" + data + "'), c=>c.charCodeAt(0))");
        }
        string test = Encoding.UTF8.GetString(Boot.Resource("smoke.js"));
        string last = null;
        for (int i = 0; i < 150 && !finished && !IsDisposed; i++)
        {
            string value = await core.ExecuteScriptAsync(test);
            if (value != last) Boot.Report(last = value);
            if (value != null && value.StartsWith("\"fail:", StringComparison.Ordinal))
                throw new InvalidOperationException(value);
            if (value == "\"early-render\"")
                await Preview(core, "-smoke");
            if (value == "\"ok\"")
            {
                await Preview(core, typeof(Boot).Assembly.GetManifestResourceInfo("smoke-late.json") != null
                    ? "-late-smoke" : "-smoke");
                Stop(null);
                return;
            }
            await Task.Delay(300);
        }
        Stop(new TimeoutException("Gameplay check failed: " + last));
    }

    private async Task Preview(CoreWebView2 core, string suffix)
    {
        string file = Path.Combine(Path.GetDirectoryName(Boot.SmokeReport), "VNBot-Mo-Trang" + suffix + ".png");
        using (var output = File.Create(file))
            await core.CapturePreviewAsync(CoreWebView2CapturePreviewImageFormat.Png, output);
    }
}

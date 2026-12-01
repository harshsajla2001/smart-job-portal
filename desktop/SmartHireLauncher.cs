using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.IO;
using System.Net;
using System.Net.Sockets;
using System.Text;
using System.Threading;

namespace SmartHireLauncher
{
    class Program
    {
        private static Process serverProcess;

        static int Main(string[] args)
        {
            Console.Title = "SmartHire — Smart Job Portal Launcher";
            Console.ForegroundColor = ConsoleColor.Cyan;
            Console.WriteLine("=================================================================");
            Console.WriteLine("  SmartHire — Smart Job Portal with Resume Analysis & Matching   ");
            Console.WriteLine("=================================================================");
            Console.ResetColor();
            Console.WriteLine();

            string baseDir = AppDomain.CurrentDomain.BaseDirectory;
            string nodeExe = Path.Combine(baseDir, "node.exe");
            string serverJs = Path.Combine(baseDir, "app", "server.js");
            string envFile = Path.Combine(baseDir, ".env");

            if (!File.Exists(nodeExe))
            {
                nodeExe = "node";
            }

            if (!File.Exists(serverJs))
            {
                Console.ForegroundColor = ConsoleColor.Red;
                Console.WriteLine("[ERROR] Missing app\\server.js next to SmartHire.exe.");
                Console.ResetColor();
                Console.WriteLine("Press any key to exit...");
                Console.ReadKey();
                return 1;
            }

            var envVars = LoadEnvFile(envFile);
            string dbUrl = envVars.ContainsKey("DATABASE_URL") ? envVars["DATABASE_URL"] : "";

            // Check if DATABASE_URL targets localhost:3306
            if (dbUrl.Contains("localhost:3306") || dbUrl.Contains("127.0.0.1:3306"))
            {
                if (!IsTcpPortOpen("127.0.0.1", 3306))
                {
                    Console.WriteLine("[DB] Local MySQL (localhost:3306) is not running. Attempting Docker Compose startup...");
                    string composeFile = Path.Combine(baseDir, "docker-compose.yml");
                    if (File.Exists(composeFile))
                    {
                        RunQuickCommand("docker", "compose up -d --wait", baseDir);
                    }

                    if (!IsTcpPortOpen("127.0.0.1", 3306))
                    {
                        Console.ForegroundColor = ConsoleColor.Yellow;
                        Console.WriteLine();
                        Console.WriteLine("[WARNING] Could not reach MySQL at localhost:3306.");
                        Console.WriteLine("  - If running locally: start Docker Desktop or MySQL Server on port 3306.");
                        Console.WriteLine("  - If sharing with a professor without local MySQL: set DATABASE_URL in .env");
                        Console.WriteLine("    to a hosted MySQL database (e.g., Aiven / TiDB Cloud / Railway).");
                        Console.ResetColor();
                        Console.WriteLine();
                    }
                }
                else
                {
                    Console.ForegroundColor = ConsoleColor.Green;
                    Console.WriteLine("[DB] MySQL detected on localhost:3306.");
                    Console.ResetColor();
                }
            }

            int port = FindAvailablePort(3000);
            string url = "http://localhost:" + port;

            Console.WriteLine("[SERVER] Starting SmartHire on " + url + " ...");

            var psi = new ProcessStartInfo
            {
                FileName = nodeExe,
                Arguments = "\"" + serverJs + "\"",
                WorkingDirectory = Path.Combine(baseDir, "app"),
                UseShellExecute = false,
                RedirectStandardOutput = true,
                RedirectStandardError = true,
                CreateNoWindow = true
            };

            foreach (var kv in envVars)
            {
                psi.EnvironmentVariables[kv.Key] = kv.Value;
            }
            psi.EnvironmentVariables["PORT"] = port.ToString();
            psi.EnvironmentVariables["HOSTNAME"] = "127.0.0.1";
            psi.EnvironmentVariables["NODE_ENV"] = "production";
            psi.EnvironmentVariables["NEXT_PUBLIC_APP_URL"] = url;
            psi.EnvironmentVariables["LOCAL_STORAGE_DIR"] = Path.Combine(baseDir, "storage", "resumes");

            serverProcess = new Process { StartInfo = psi };
            serverProcess.OutputDataReceived += (s, e) => { if (!string.IsNullOrEmpty(e.Data)) Console.WriteLine("  " + e.Data); };
            serverProcess.ErrorDataReceived += (s, e) => { if (!string.IsNullOrEmpty(e.Data)) Console.WriteLine("  [log] " + e.Data); };

            AppDomain.CurrentDomain.ProcessExit += (s, e) => StopServer();
            Console.CancelKeyPress += (s, e) => { e.Cancel = true; StopServer(); Environment.Exit(0); };

            serverProcess.Start();
            serverProcess.BeginOutputReadLine();
            serverProcess.BeginErrorReadLine();

            bool healthy = WaitForHealth(url + "/api/health", 25);
            if (healthy)
            {
                Console.ForegroundColor = ConsoleColor.Green;
                Console.WriteLine();
                Console.WriteLine("[READY] SmartHire is live at: " + url);
                Console.ResetColor();
                Console.WriteLine();
                Console.WriteLine("Demo Accounts:");
                Console.WriteLine("  Candidate : aarav.sharma@example.com  / Candidate@123");
                Console.WriteLine("  Recruiter : ananya.verma@technova.io  / Recruiter@123");
                Console.WriteLine("  Admin     : admin@smarthire.dev       / Admin@12345");
                Console.WriteLine();
                Console.WriteLine("Opening your browser automatically...");
                try { Process.Start(new ProcessStartInfo(url) { UseShellExecute = true }); } catch { }
            }
            else
            {
                Console.ForegroundColor = ConsoleColor.Red;
                Console.WriteLine("[ERROR] Server did not respond in time. Check logs above.");
                Console.ResetColor();
            }

            Console.WriteLine();
            Console.WriteLine("Keep this window open while using SmartHire.");
            Console.WriteLine("Press ENTER to stop the server and exit...");
            Console.ReadLine();

            StopServer();
            return 0;
        }

        private static void StopServer()
        {
            try
            {
                if (serverProcess != null && !serverProcess.HasExited)
                {
                    serverProcess.Kill();
                    serverProcess.WaitForExit(3000);
                }
            }
            catch { }
        }

        private static Dictionary<string, string> LoadEnvFile(string path)
        {
            var map = new Dictionary<string, string>(StringComparer.OrdinalIgnoreCase);
            if (!File.Exists(path)) return map;
            foreach (string rawLine in File.ReadAllLines(path, Encoding.UTF8))
            {
                string line = rawLine.Trim();
                if (string.IsNullOrEmpty(line) || line.StartsWith("#")) continue;
                int eq = line.IndexOf('=');
                if (eq <= 0) continue;
                string key = line.Substring(0, eq).Trim();
                string val = line.Substring(eq + 1).Trim();
                if ((val.StartsWith("\"") && val.EndsWith("\"")) || (val.StartsWith("'") && val.EndsWith("'")))
                {
                    if (val.Length >= 2) val = val.Substring(1, val.Length - 2);
                }
                map[key] = val;
            }
            return map;
        }

        private static bool IsTcpPortOpen(string host, int port)
        {
            try
            {
                using (var client = new TcpClient())
                {
                    var result = client.BeginConnect(host, port, null, null);
                    bool success = result.AsyncWaitHandle.WaitOne(TimeSpan.FromMilliseconds(800));
                    if (!success) return false;
                    client.EndConnect(result);
                    return true;
                }
            }
            catch { return false; }
        }

        private static int FindAvailablePort(int preferred)
        {
            for (int p = preferred; p < preferred + 20; p++)
            {
                if (!IsTcpPortOpen("127.0.0.1", p)) return p;
            }
            return preferred;
        }

        private static void RunQuickCommand(string file, string args, string workDir)
        {
            try
            {
                var p = Process.Start(new ProcessStartInfo
                {
                    FileName = file,
                    Arguments = args,
                    WorkingDirectory = workDir,
                    UseShellExecute = false,
                    CreateNoWindow = false
                });
                if (p != null) p.WaitForExit(30000);
            }
            catch { }
        }

        private static bool WaitForHealth(string healthUrl, int maxSeconds)
        {
            for (int i = 0; i < maxSeconds * 2; i++)
            {
                try
                {
                    var req = (HttpWebRequest)WebRequest.Create(healthUrl);
                    req.Timeout = 1000;
                    using (var resp = (HttpWebResponse)req.GetResponse())
                    {
                        if ((int)resp.StatusCode == 200) return true;
                    }
                }
                catch { }
                Thread.Sleep(500);
            }
            return false;
        }
    }
}

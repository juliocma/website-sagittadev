using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.Drawing;
using System.Drawing.Imaging;
using System.IO;
using System.Linq;
using System.Reflection;
using System.Runtime.InteropServices;
using System.Text;
using System.Text.RegularExpressions;
using System.Web.Script.Serialization;

public static class CatalogExporter
{
    public static void Export(string executable, string xnaPath, string output, string site)
    {
        var game = Assembly.ReflectionOnlyLoadFrom(executable);
        var xna = Assembly.LoadFrom(xnaPath);
        var decompress = xna.GetType("Microsoft.Xna.Framework.Content.DecompressStream", true)
            .GetConstructor(BindingFlags.Instance | BindingFlags.Public | BindingFlags.NonPublic,
                null, new[] { typeof(Stream), typeof(int), typeof(int) }, null);

        // Read the same JSON dialect as the installed game, including comments and trailing commas.
        var jsonBytes = new MemoryStream();
        using (var resource = game.GetManifestResourceStream("Terraria.Libraries.JSON.NET.Newtonsoft.Json.dll"))
            resource.CopyTo(jsonBytes);
        var json = Assembly.Load(jsonBytes.ToArray()).GetType("Newtonsoft.Json.JsonConvert", true);
        var deserialize = json.GetMethod("DeserializeObject", new[] { typeof(string), typeof(Type) });
        var english = ReadLanguage(game, deserialize, "en-US");
        var portuguese = ReadLanguage(game, deserialize, "pt-BR");
        if (!english.ContainsKey("ItemName.DirtBlock") || !portuguese.ContainsKey("ItemName.DirtBlock"))
            throw new InvalidDataException("Localizacoes de itens en-US e pt-BR nao encontradas.");

        var ids = game.GetType("Terraria.ID.ItemID", true).GetFields(BindingFlags.Public | BindingFlags.Static)
            .Where(field => field.IsLiteral && field.FieldType == typeof(short))
            .Select(field => new { field.Name, Id = (short)field.GetRawConstantValue() })
            .Where(field => field.Id > 0)
            .GroupBy(field => field.Id)
            .OrderBy(group => group.Key);

        var textures = Path.Combine(Path.GetDirectoryName(executable), "Content", "Images");
        if (!File.Exists(Path.Combine(textures, "Item_2.xnb")))
            throw new DirectoryNotFoundException("Texturas do Terraria nao encontradas em " + textures);

        var sprites = Path.Combine(output, "sprites");
        Directory.CreateDirectory(sprites);
        var blank = Path.Combine(site, "sprites", "Item_-1.png");
        if (File.Exists(blank)) File.Copy(blank, Path.Combine(sprites, "Item_-1.png"));

        var entries = new List<object> { new { id = -1, en = " ", pt_br = " " } };
        int spriteCount = 0;
        foreach (var group in ids)
        {
            var item = group.FirstOrDefault(field => english.ContainsKey("ItemName." + field.Name)) ?? group.First();
            var key = "ItemName." + item.Name;
            var source = Path.Combine(textures, "Item_" + item.Id + ".xnb");
            if (!english.ContainsKey(key) && !File.Exists(source)) continue;

            var en = Translate(key, english, english, item.Name, 0);
            var pt = Translate(key, portuguese, english, item.Name, 0);
            entries.Add(new { id = item.Id, en = en, pt_br = pt });
            if (File.Exists(source))
            {
                try { ExportTexture(source, Path.Combine(sprites, "Item_" + item.Id + ".png"), decompress); }
                catch (Exception error) { throw new InvalidDataException("Falha ao converter " + source, error); }
                spriteCount++;
            }
        }

        var version = FileVersionInfo.GetVersionInfo(executable).ProductVersion;
        var serializer = new JavaScriptSerializer();
        using (var writer = new StreamWriter(Path.Combine(output, "items.json"), false, new UTF8Encoding(false)))
        {
            writer.WriteLine("{");
            writer.WriteLine("    \"version\": " + serializer.Serialize(version) + ",");
            writer.WriteLine("    \"items\": [");
            for (var index = 0; index < entries.Count; index++)
                writer.WriteLine("        " + serializer.Serialize(entries[index]) + (index == entries.Count - 1 ? "" : ","));
            writer.WriteLine("    ]");
            writer.WriteLine("}");
        }
        Console.WriteLine("Terraria {0}: {1} itens, {2} sprites do jogo.", version, entries.Count - 1, spriteCount);
    }

    private static Dictionary<string, string> ReadLanguage(Assembly game, MethodInfo deserialize, string culture)
    {
        var words = new Dictionary<string, string>(StringComparer.Ordinal);
        var prefix = "Terraria.Localization.Content." + culture;
        foreach (var file in game.GetManifestResourceNames().Where(name =>
            name.StartsWith(prefix + ".", StringComparison.Ordinal) && name.EndsWith(".json", StringComparison.Ordinal)))
        {
            using (var reader = new StreamReader(game.GetManifestResourceStream(file)))
            {
                var document = (Dictionary<string, Dictionary<string, string>>)deserialize.Invoke(null,
                    new object[] { reader.ReadToEnd(), typeof(Dictionary<string, Dictionary<string, string>>) });
                foreach (var category in document)
                    foreach (var entry in category.Value)
                        words[category.Key + "." + entry.Key] = entry.Value;
            }
        }
        return words;
    }

    private static string Translate(string key, Dictionary<string, string> language,
        Dictionary<string, string> english, string fallback, int depth)
    {
        string value;
        if (depth > 10 || (!language.TryGetValue(key, out value) && !english.TryGetValue(key, out value)))
            return fallback;
        return Regex.Replace(value, @"\{\$([\w.]+)\}", match =>
            Translate(match.Groups[1].Value, language, english, fallback, depth + 1));
    }

    private static void ExportTexture(string source, string destination, ConstructorInfo decompress)
    {
        using (var stream = File.OpenRead(source))
        using (var header = new BinaryReader(stream, Encoding.UTF8, true))
        {
            if (Encoding.ASCII.GetString(header.ReadBytes(4)) != "XNBw" || header.ReadByte() != 5)
                throw new InvalidDataException("Cabecalho XNB inesperado.");
            var flags = header.ReadByte();
            var totalSize = header.ReadInt32();
            if (totalSize != stream.Length || (flags & 0x40) != 0)
                throw new InvalidDataException("Tamanho ou compressao XNB inesperados.");
            if ((flags & 0x80) == 0)
                WritePng(stream, destination);
            else
            {
                var decodedSize = header.ReadInt32();
                using (var decoded = (Stream)decompress.Invoke(new object[] { stream, totalSize - 14, decodedSize }))
                    WritePng(decoded, destination);
            }
        }
    }

    private static void WritePng(Stream stream, string destination)
    {
        using (var reader = new XnbReader(stream))
        {
            var readerCount = reader.ReadIndex();
            var readers = new string[readerCount];
            for (var i = 0; i < readerCount; i++)
            {
                readers[i] = reader.ReadString();
                reader.ReadInt32(); // Type reader version.
            }
            reader.ReadIndex(); // Shared resources.
            var textureReader = reader.ReadIndex() - 1;
            if (textureReader < 0 || textureReader >= readers.Length ||
                !readers[textureReader].StartsWith("Microsoft.Xna.Framework.Content.Texture2DReader,", StringComparison.Ordinal) ||
                reader.ReadInt32() != 0)
                throw new InvalidDataException("Formato de textura diferente de Texture2D Color.");

            var width = reader.ReadInt32();
            var height = reader.ReadInt32();
            var levels = reader.ReadInt32();
            var length = reader.ReadInt32();
            if (width <= 0 || height <= 0 || levels <= 0 || length != (long)width * height * 4)
                throw new InvalidDataException("Dimensoes de textura invalidas.");
            var pixels = reader.ReadBytes(length);
            if (pixels.Length != length) throw new EndOfStreamException();

            // XNA stores RGBA with premultiplied alpha. GDI+ accepts premultiplied BGRA.
            for (int i = 0; i < pixels.Length; i += 4)
            {
                var red = pixels[i];
                pixels[i] = pixels[i + 2];
                pixels[i + 2] = red;
            }
            using (var bitmap = new Bitmap(width, height, PixelFormat.Format32bppPArgb))
            {
                var bounds = new Rectangle(0, 0, width, height);
                var data = bitmap.LockBits(bounds, ImageLockMode.WriteOnly, bitmap.PixelFormat);
                try
                {
                    for (var y = 0; y < height; y++)
                        Marshal.Copy(pixels, y * width * 4, IntPtr.Add(data.Scan0, y * data.Stride), width * 4);
                }
                finally { bitmap.UnlockBits(data); }
                bitmap.Save(destination, ImageFormat.Png);
            }
        }
    }

    private sealed class XnbReader : BinaryReader
    {
        public XnbReader(Stream stream) : base(stream, Encoding.UTF8, true) { }
        public int ReadIndex() { return Read7BitEncodedInt(); }
    }
}

import java.io.*;
import java.nio.file.*;
import java.time.LocalDateTime;
import java.util.jar.*;

/** Sorted entries and fixed ZIP timestamps, independent of host timezone. */
public class Archive {
  public static JarEntry entry(String name) {
    JarEntry entry = new JarEntry(name);
    // ZIP's exact 1980 epoch is also the JDK's "before DOS time" sentinel.
    // That sentinel adds a timezone-dependent extended timestamp. Use an
    // ordinary DOS date so identical entries have identical bytes on every host.
    entry.setTimeLocal(LocalDateTime.of(2000, 1, 1, 0, 0));
    return entry;
  }

  public static void main(String[] args) throws Exception {
    Path root = Paths.get(args[0]);
    try (JarOutputStream out = new JarOutputStream(new FileOutputStream(args[1]));
         java.util.stream.Stream<Path> paths = Files.walk(root)) {
      for (Path file : (Iterable<Path>) paths.filter(Files::isRegularFile).sorted()::iterator) {
        out.putNextEntry(entry(root.relativize(file).toString().replace(File.separatorChar, '/')));
        Files.copy(file, out);
        out.closeEntry();
      }
    }
  }
}

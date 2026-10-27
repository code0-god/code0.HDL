import java.io.*;
import java.lang.reflect.InvocationTargetException;
import java.nio.file.*;
import java.util.Arrays;

/** Fresh-JVM compiler and simulator launcher; never bundles learner classes. */
public class Launcher {
  static void delete(File file) throws IOException {
    File[] children = file.listFiles();
    if (children != null) for (File child : children) delete(child);
    if (file.exists() && !file.delete()) throw new IOException("Cannot delete " + file);
  }

  static void clean() throws IOException {
    for (String path : new String[]{"/files/jobs", "/files/test_run_dir", "/files/dump.vcd"})
      delete(new File(path));
  }

  static File firstVcd(File directory) {
    File[] entries = directory.listFiles();
    if (entries == null) return null;
    for (File entry : entries) {
      if (entry.isFile() && entry.getName().endsWith(".vcd")) return entry;
      if (entry.isDirectory()) {
        File found = firstVcd(entry);
        if (found != null) return found;
      }
    }
    return null;
  }

  public static void main(String[] args) throws Exception {
    String root = args[0], mode = args[1];
    if (mode.equals("prepare")) {
      clean();
      if (!new File(root + "/classes").mkdirs()) throw new IOException("Cannot create job");
      return;
    }
    if (mode.equals("cleanup")) {
      clean();
      return;
    }
    if (mode.equals("copy-vcd")) {
      File source = firstVcd(new File("test_run_dir"));
      if (source != null)
        Files.copy(source.toPath(), Paths.get("dump.vcd"), StandardCopyOption.REPLACE_EXISTING);
      return;
    }
    System.setOut(new PrintStream(root + "/" + mode + "-stdout.txt", "UTF-8"));
    System.setErr(new PrintStream(root + "/" + mode + "-stderr.txt", "UTF-8"));
    int status = 0;
    try {
      if (mode.equals("compile")) {
        if (!new scala.tools.nsc.MainClass().process(Arrays.copyOfRange(args, 2, args.length)))
          status = 1;
      } else if (mode.equals("run")) {
        Class.forName("Main").getMethod("main", String[].class).invoke(null, (Object) new String[0]);
      } else throw new IllegalArgumentException("Unknown phase: " + mode);
    } catch (Throwable error) {
      if (error instanceof InvocationTargetException)
        error = ((InvocationTargetException) error).getTargetException();
      // CheerpJ 4.3's StackTraceElement.of fails on Scala NoStackTrace errors.
      if (error instanceof scala.util.control.NoStackTrace && !scala.util.control.NoStackTrace.noSuppression())
        error.setStackTrace(new StackTraceElement[0]);
      error.printStackTrace();
      status = 1;
    }
    System.out.flush();
    System.err.flush();
    try (PrintWriter out = new PrintWriter(root + "/" + mode + "-status.txt")) {
      out.println(status);
    }
  }
}

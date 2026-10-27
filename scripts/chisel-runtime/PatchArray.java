import java.io.*;
import java.util.jar.*;
import scala.tools.asm.*;

/** Scala 2.13.16 compatibility patch: only the Array.copy assignability guard. */
public class PatchArray {
  public static void main(String[] args) throws Exception {
    int[] patches = {0};
    try (JarFile input = new JarFile(args[0]);
         JarOutputStream output = new JarOutputStream(new FileOutputStream(args[1]))) {
      java.util.Enumeration<JarEntry> entries = input.entries();
      while (entries.hasMoreElements()) {
        JarEntry entry = entries.nextElement();
        byte[] bytes;
        try (InputStream stream = input.getInputStream(entry)) { bytes = stream.readAllBytes(); }
        if (entry.getName().equals("scala/Array$.class")) {
          ClassReader reader = new ClassReader(bytes);
          ClassWriter writer = new ClassWriter(reader, 0);
          reader.accept(new ClassVisitor(Opcodes.ASM9, writer) {
            @Override public MethodVisitor visitMethod(int access, String name, String desc, String sig, String[] exceptions) {
              MethodVisitor mv = super.visitMethod(access, name, desc, sig, exceptions);
              if (!name.equals("copy")) return mv;
              return new MethodVisitor(Opcodes.ASM9, mv) {
                @Override public void visitMethodInsn(int opcode, String owner, String method, String descriptor, boolean itf) {
                  if (owner.equals("java/lang/Class") && method.equals("isAssignableFrom")) {
                    super.visitMethodInsn(Opcodes.INVOKESTATIC,"ArrayCompatibility","assignable","(Ljava/lang/Class;Ljava/lang/Class;)Z",false);
                    patches[0]++;
                  } else super.visitMethodInsn(opcode,owner,method,descriptor,itf);
                }
              };
            }
          }, 0);
          bytes = writer.toByteArray();
        }
        output.putNextEntry(Archive.entry(entry.getName()));
        output.write(bytes);
        output.closeEntry();
      }
    }
    if (patches[0] != 1) throw new AssertionError("Expected one Array.copy guard, got " + patches[0]);
    System.out.println("PATCHED_GUARDS=" + patches[0]);
  }
}

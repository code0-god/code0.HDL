/** Correct JVM assignability guard for primitive versus reference arrays. */
public class ArrayCompatibility {
  public static boolean assignable(Class<?> target, Class<?> source) {
    if (target.isArray() && source.isArray()) {
      Class<?> tc = target.getComponentType(), sc = source.getComponentType();
      if (tc.isPrimitive() != sc.isPrimitive()) return false;
    }
    return target.isAssignableFrom(source);
  }
}

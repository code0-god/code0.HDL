module operators;
  reg [3:0] a, b;
  reg [3:0] sum4, diff;
  reg [4:0] sum5;
  reg [7:0] pow, u, wide, grouped;
  reg signed [7:0] s;
  reg [3:0] q;
  reg [2:0] n;

  initial begin
    a = 4'd12;
    b = 4'd5;
    // A 4-bit target keeps the low four bits of 17; a 5-bit target keeps the carry.
    sum4 = a + b;
    sum5 = a + b;
    // Unsigned 5 - 12 wraps around modulo 16.
    diff = b - a;
    pow = b ** 2;
    $display("ARITH sum4=%0d sum5=%0d diff=%0d pow=%0d", sum4, sum5, diff, pow);
    // Dividing by a power of two is a shift; dividing by zero gives x.
    $display("DIV a/b=%0d a%%b=%0d a/4=%0d a%%4=%0d a/0=%0d", a / b, a % b, a / 4, a % 4, a / 4'd0);

    // The same bits, unsigned and signed: only >>> on the signed copy repeats the sign bit.
    u = 8'b1001_0110;
    s = 8'sb1001_0110;
    n = 3;
    $display("SHIFT u>>2=%b u>>>2=%b s>>2=%b s>>>2=%b", u >> 2, u >>> 2, s >> 2, s >>> 2);
    $display("SHIFTN n=%0d u<<n=%b u>>n=%b", n, u << n, u >> n);

    // One unsigned operand makes the comparison unsigned: -1 is read as 255.
    s = -1;
    $display("COMPARE signed=%b mixed=%b", s < 8'sd1, s < 8'd1);

    // == returns x only when equality is undecidable; === compares x as a value.
    q = 4'b10x1;
    $display("EQUAL q==10x1:%b q===10x1:%b q==0000:%b", q == 4'b10x1, q === 4'b10x1, q == 4'b0000);

    // Each pair: as written, then with the parentheses the writer meant.
    $display("PREC-AND %b %b", a & b == 4'd4, (a & b) == 4'd4);
    wide = a + b << 1;
    grouped = a + (b << 1);
    $display("PREC-SHIFT %0d %0d", wide, grouped);
    $display("PREC-NOT %b %b", !a == b, !(a == b));

    // A $display argument has no target, so a + b stays 4 bits wide.
    $display("SELF a+b=%0d", a + b);
    $finish;
  end
endmodule

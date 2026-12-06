// function rightAngleTriangle(n = 5){
//     for(let row = n; row <= n ; row++){
//         console.log("*".repeat(row).trim());
//     }
// }

// rightAngleTriangle();

// function invertedRightAngleTriangle(n= 5){
//     for(let row = n; row >=1; row--){
//         console.log("*".repeat(row).trim());
//     }
// }

// invertedRightAngleTriangle();

// function centerPyramid(n = 5){
//     for(let i = 1; i <= n; i++){
//         let spaces = " ".repeat(n - i);
//         let stars = "*".repeat(i * 2 - 1);
//         console.log(spaces + stars);
//     }
// }

// centerPyramid();

// function diamondPattern(n = 5){
//     for(let i = 1; i <= n; i++){
//         let spaces = " ".repeat(n - i);
//         let stars = "*".repeat(i * 2 - 1);
//         console.log(spaces + stars);
//     }
//     for(let i = n - 1; i >= 1; i--){
//         let spaces = " ".repeat(n - i);
//         let stars = "*".repeat(i * 2 - 1);
//         console.log(spaces + stars);
//     }
// }

// diamondPattern();

// function hollowSquare(n = 5){
//     for(let row = 1; row <= n; row++){
//         let line = "";
//         for(let col = 1; col <= n; col++){
//             let isBorder = row == 1 || row == n || col == 1 || col == n;
//             line += isBorder ? "*" : " ";
//         }
//         console.log(line);
//     }
// }

// hollowSquare();
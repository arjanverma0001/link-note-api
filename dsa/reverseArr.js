// function reverseArr(arr){
//     let newArr = [];
//     for(let i = 0; i < arr.length; i++){
//         newArr[i] = arr[(arr.length - 1) - i];
//     }
//     return newArr;
// }


function reverseArr(arr){
    let left = 0;
    let right = arr.length - 1;
    while(left < right){
        [arr[left], arr[right]] = [arr[right], arr[left]];
        left++;
        right--;
    }
    return arr;
}
console.log(reverseArr([1,2,4,5,3]));
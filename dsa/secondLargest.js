function secondLargest(arr){
    let largest = -Infinity;
    let second = -Infinity;
    for(const a of arr){
        if(a > largest){
            second = largest;
            largest = a;
        }
        else if(a > second && a < largest){
            second = a;
        }
    }
    return second === -Infinity ? null : second;
} 
console.log(secondLargest([12, 35, 1, 10, 34, 1])); // 34
console.log(secondLargest([5, 5, 5])); // null
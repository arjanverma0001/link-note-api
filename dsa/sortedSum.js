function twoSumSorted(arr, target){

    let left = 0;
    let right = arr.length - 1;

    while(left < right){
        let sum = arr[left] + arr[right];
        if(sum === target){
            return [left, right];
        }
        if(sum < target){
            left++
        }
        if(sum > target){
            right--;
        }
    }
    return [];
}



console.log(twoSumSorted([2, 7, 9, 11, 15], 11)); // [0, 1]